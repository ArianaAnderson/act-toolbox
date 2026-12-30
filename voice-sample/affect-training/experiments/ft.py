"""Fine-tune Whisper layers 5 to 8. The final version of this is ../train_affect.py.

Exploratory: kept as a record of how the final models were chosen, not needed
to use or retrain them. See README.md in this folder.
"""

# fine-tune whisper layers 5..8 with a multi-layer averaged head
import sys, time, json, copy
from dev import *
import torch, torch.nn as nn, torch.nn.functional as F
from transformers import WhisperModel

torch.set_num_threads(2)
torch.manual_seed(0)
mode = sys.argv[1]
EP = int(sys.argv[2])
LRATE = float(sys.argv[3])
tag = sys.argv[4]


def cache(p):
    l = np.load(p + "_len.npy")
    o = np.r_[0, np.cumsum(l)]
    return np.memmap(p + ".bin", "float16", "r", shape=(int(o[-1]), 768)), o


XT, OT = cache("ft4")
XV, OV = cache("fv4")


def batch(X, o, ix):
    return nn.utils.rnn.pad_sequence(
        [torch.from_numpy(np.asarray(X[o[i] : o[i + 1]], "float32")) for i in ix],
        batch_first=True,
    ), torch.tensor([o[i + 1] - o[i] for i in ix])


class Net(nn.Module):
    def __init__(s):
        super().__init__()
        e = WhisperModel.from_pretrained("openai/whisper-small.en").encoder
        s.layers = nn.ModuleList(e.layers[4:8])
        s.norm = nn.ModuleList(
            nn.BatchNorm1d(768, affine=False, momentum=None) for _ in range(5)
        )
        s.heads = nn.ModuleList(nn.Linear(768, 6) for _ in range(5))
        s.drop = nn.Dropout(0.2)

    def pools(s, z, n):
        T = z.shape[1]
        m = torch.arange(T)[None] < n[:, None]
        am = torch.zeros(len(n), 1, 1, T).masked_fill(~m[:, None, None], -1e9)
        P = []
        f = lambda z: (z * m[..., None]).sum(1) / n[:, None]
        P.append(f(z))
        for l in s.layers:
            z = l(z, am)
            z = z[0] if isinstance(z, tuple) else z
            P.append(f(z))
        return P

    def forward(s, z, n):
        return [h(s.drop(b(p))) for h, b, p in zip(s.heads, s.norm, s.pools(z, n))]


net = Net()
fold = folds[0] if mode == "dev" else (np.arange(len(Y)), np.array([], int))
a, b = fold


def run(X, o, ix):
    net.eval()
    out = np.zeros((len(ix), 6))
    q = np.argsort([o[i + 1] - o[i] for i in ix])
    with torch.no_grad():
        for k in range(0, len(ix), 24):
            j = q[k : k + 24]
            z, nn_ = batch(X, o, ix[j])
            out[j] = (
                torch.stack([F.log_softmax(v, 1) for v in net(z, nn_)]).mean(0).numpy()
            )
    return out


rvi = np.flatnonzero(L[n:, 0] == "rav")


def ev(t):
    if mode != "dev":
        return
    O = run(XT, OT, b)
    A = run(XV, OV, rvi)
    c, m = D[b] == "c", D[b] == "m"
    r = [br(Y[b][c], O[c]), br(Y[b][m], O[m]), br(L[n:, 2][rvi], A)]
    print(t, [round(float(v), 3) for v in r], round(float(np.mean(r)), 3), flush=True)


# start the heads from the frozen solution
Xs = [load("whi", l)[0][a] for l in range(4, 9)]
for k, X in enumerate(Xs):
    h = Head(3e-4 if k else 3e-4).fit(X, Y[a], D[a])
    net.norm[k].running_mean[:] = torch.tensor(h.mu)
    net.norm[k].running_var[:] = torch.tensor(h.sd**2)
    with torch.no_grad():
        net.heads[k].weight[:] = torch.tensor(h.m.coef_)
        net.heads[k].bias[:] = torch.tensor(h.m.intercept_)
del Xs
ev("frozen")
w = weights(Y[a], D[a])
W = np.zeros(len(Y))
W[a] = np.clip(w, 0, 4)
yi = np.array([E6.index(v) for v in Y])
opt = torch.optim.AdamW(
    [
        {"params": net.layers.parameters(), "lr": LRATE},
        {"params": net.heads.parameters(), "lr": LRATE * 5},
    ],
    weight_decay=0.05,
)
B = 16
tot = EP * (len(a) // B)
step = 0
rng = np.random.default_rng(0)
t0 = time.time()
sch = torch.optim.lr_scheduler.LambdaLR(
    opt, lambda s: min(1, (s + 1) / 100) * max(0.02, 1 - s / tot)
)
for ep in range(EP):
    p = rng.permutation(a)
    ch = [p[i : i + B * 20] for i in range(0, len(p), B * 20)]
    bs = []
    for c in ch:
        c = c[np.argsort([OT[i + 1] - OT[i] for i in c])]
        q = [c[i : i + B] for i in range(0, len(c), B)]
        rng.shuffle(q)
        bs += q
    for ix in bs:
        net.train()
        [m.eval() for m in net.norm]
        z, nn_ = batch(XT, OT, ix)
        # hide a random stretch of time so no single moment decides
        for i in range(len(ix)):
            k = int(nn_[i] * 0.15 * rng.random())
            s = rng.integers(0, int(nn_[i]) - k)
            z[i, s : s + k] = 0
        yb = torch.tensor(yi[ix])
        wb = torch.tensor(W[ix], dtype=torch.float32)
        loss = (
            sum(
                (
                    F.cross_entropy(o, yb, reduction="none", label_smoothing=0.1) * wb
                ).mean()
                for o in net(z, nn_)
            )
            / 5
        )
        opt.zero_grad()
        loss.backward()
        nn.utils.clip_grad_norm_(net.parameters(), 1)
        opt.step()
        sch.step()
        step += 1
        if step % 50 == 0:
            print(
                "  step",
                step,
                "/",
                tot,
                round(loss.item(), 3),
                round(time.time() - t0),
                flush=True,
            )
    ev(f"epoch {ep+1}")
    torch.save(net.state_dict(), f"ft_{tag}.pt")
    np.save(f"ft_{tag}_val.npy", run(XV, OV, np.arange(len(OV) - 1)))
