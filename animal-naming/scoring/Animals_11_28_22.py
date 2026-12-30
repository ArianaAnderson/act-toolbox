#!/usr/bin/env python3
# ==========================================================================
# ANIMAL NAMING: FULL TRANSCRIPTION AND SCORING SCRIPT (2022)
# ==========================================================================
# DO NOT CHANGE THE SCORING RULES without Dr. Anderson's approval. Changes
# approved December 29, 2026 are marked "COUNT EACH ANIMAL ONCE" and "HOW
# ANIMALS ARE FOUND".
#
# Input : one voice recording (default sample_recording.m4a, or argument 1)
# Output: <recording>_Animals_Score.txt, plus temporary audio chunks
# Needs : animals_Sorted.csv, SizeAdjectives.csv, BirdList2.csv,
#         SnakeList2.csv, Doglist.csv, HorseList.csv, FishList.csv, and
#         silence.wav. All are in this folder. Run the script from here.
# Usage : python3 Animals_11_28_22.py recording.wav outputfolder
#         Both arguments are required. The output folder is printed, not used.
#
# Order of work:
#   1. Convert the audio to WAV and keep the first 60 seconds
#   2. Define countAnimals() and countPlurals()
#   3. Transcribe three ways: whole file, chunks, and chunks padded with silence
#   4. Combine the animals found in all three
#   5. Check for a category plus a member, such as "dog" and "poodle"
#   6. Count plurals, repeats, and non-animal words
#   7. Print the results and write the score file
# ==========================================================================
### to do: size words, "ant" problem (plant = =ant animal according to current code)
# -*- coding: utf-8 -*-
#"""Created on Wed Sep 21 10:07:13 2022 @author: ariana """
#Next tests: digit span, FAS, CVLT, Test of premorbid fuctioning
###Ariana Anderson
###5/31/2022
###This code works in the backend to transcribe and analyze spoken feedback on performances that were obtained via the chorus app.
#tkinter for GUI
#Microphone
#https://stackabuse.coffm/introduction-to-speech-recognition-with-python/

##TO DO: Update animals to make plurals of all on the search list!

import speech_recognition as sr
import os
import re
import csv
import pandas as pd
import numpy as np
import sys
from pydub import AudioSegment
from pydub.silence import split_on_silence
# load data

##To run in batch mode: for f in *.wav; do python '/Users/ariana/Dropbox/NEAProposal/NEA/NEA_Affect.py' $f temparg; done


###Animals Project
###Convert audio: preprocess to make sure 1 minute, wav, silence removed, etc...
###Step 1: Speech -> Text   https://www.thepythoncode.com/article/using-speech-recognition-to-convert-speech-to-text-python
###Step 2: Identify which animal words are present
###Step 3:  Compute Metrics
###Step 4:  Affect detection  https://pypi.org/project/my-voice-analysis/ OR
##  https://www.thepythoncode.com/article/building-a-speech-emotion-recognizer-using-sklearn https://github.com/x4nth055/emotion-recognition-using-speech



#filename = "./AnimalsArianaSample.m4a"
#filename = "./NewRecording130.m4a"
#filename="./mywav_reduced_noise.wav"
filename= "./sample_recording.m4a"
#filename="ArianaAnimalsSample2withList.m4a"
#filename = "./16-122828-0002.wav"

print("I want you to bring to mind as many animals as you can think of in about a minute.  They can be any kind of animal at all, from the zoo to the jungle or ocean.  No mythical animals.  Just tell me as many as you can, as rapidly as you can.  Ready?  Go!")
# main program starts here
if __name__ == '__main__':
    # total arguments
    n = len(sys.argv)
    print("Total arguments passed:", n)
    # Arguments passed
    print("\nName of Python script:", sys.argv[0])
    print("\nArguments passed:", end = " ") 
    for i in range(1, n):
        print(sys.argv[i], end = " ")
    #Now check for extra arguments
    if (len(sys.argv) == 3):
        argument1 = sys.argv[1]
        argument2 = sys.argv[2]
        print("Arguments:", argument1, argument2)
        filename = argument1
        print("Filename is:", filename)
        outputdir = argument2
        print("Output Directory is:", outputdir)
        

  
# extract the file name and extension  # this will return a tuple of root and extension
# ---- 1. PREPARE THE AUDIO ----
split_tup = os.path.splitext(filename)
file_name = re.sub(r'[^\w]', '',split_tup[0],)
split_tup = os.path.basename(filename)
print(split_tup)
file_extension = split_tup[-3:]  
print("File Name: ", file_name)
print("File Extension: ", file_extension)    


##Check if file needs conversion.    
if  file_extension=="wav":
    print("File is in wav format!  No conversion necessary.")
else:  
    print("Converting input file to .wav format.  If input audio file is longer than 60 seconds, only the first minute of speech will be used for processing.")
    ffmpeg_command="/usr/local/bin/ffmpeg -y -i "+filename+" -acodec pcm_s16le -ac 1 -ar 16000 "+file_name+".wav"
    print(ffmpeg_command)
    stream = os.popen(ffmpeg_command)
    output = stream.read()
    output
    

##Then slice into 60 seconds. Only retain first 60 seconds.
ffmpeg_command="/usr/local/bin/ffmpeg -i "+file_name+".wav -ss 00:00:00 -to 60 -c copy -y "+file_name+"_final.wav"
print(ffmpeg_command)
stream = os.popen(ffmpeg_command)
output = stream.read()
output



#ffprobe -i NewRecording114_silence_removed.wav -show_entries format=duration -v quiet -of csv="p=0"  SPLIT COMMAND TO RETAIN " IN FFMEG_COMMAND
# Report the length. This reads <name>_temp.wav, which this script does not
# create, so the length normally prints blank. Scoring is not affected.
ffmpeg_command1="/usr/local/bin/ffprobe -i "+file_name+"_temp.wav "
ffmpeg_command2='-show_entries format=duration -v quiet -of csv="p=0"'
ffmpeg_command=ffmpeg_command1+ffmpeg_command2
stream = os.popen(ffmpeg_command)
output = stream.read()
output

print("Length of input audio file:")
print(ffmpeg_command)
print(output)


########

# ---- 2. COUNTING FUNCTIONS ----
# myText is opened but nothing is written to it, so <name>_text.txt is empty.
myText = open(os.path.splitext(filename)[0]+'_text.txt','w')

# ---- HOW ANIMALS ARE FOUND ----
# Changed December 29, 2026 at Dr. Anderson's request:
#   - Only whole words match. Before, "crowded" counted as "crow", and size
#     words were removed from inside other words ("stallion" lost "tall").
#   - Names that need their size word are found first: "great dane" scores 1.
#     Before, "great" was removed and nothing was left to count.
# The website uses the same method, in ../scorer.js.

# Read one word list. Keeps letters, digits, and single names, in lower case.
def readWordList(list_file):
    with open(list_file, "r", encoding='utf-8-sig') as file:
        names=[re.sub(r'[^A-Za-z0-9 ]+', '', str(row)).lower().strip() for row in csv.reader(file, delimiter=",")]
    return [name for name in names if name]

# The ways a name can end when there is more than one. Most plurals are
# already in the list; this covers the rest, such as "octopi".
def nameForms(name):
    forms=[name]
    # "Does" is nearly always the everyday word, not more than one doe.
    if not name.endswith("s") and name!="doe":
        forms.append(name+"s")
    if name.endswith(("s","x","z","ch","sh","o")):
        forms.append(name+"es")
    if name.endswith("y"):
        forms.append(name[:-1]+"ies")
    if name.endswith("f"):
        forms.append(name[:-1]+"ves")
    if name.endswith("us"):
        forms.append(name[:-2]+"i")
    return forms

# Remove a name, as whole words. Returns the new text and how many were found.
# Extra spaces are left, so the words on each side cannot join together.
def removeWhole(text, name):
    count=0
    for form in nameForms(name):
        if " "+form+" " in text:
            text, times=re.subn(" "+form+"(?= )", " ", text)
            count=count+times
    return text, count

# Names that need their size word, such as "great dane". Without it, nothing
# left in the name is an animal. "Giant panda" is not one, because "panda" is
# an animal, so "giant panda, panda" is still one animal.
def findSizeNames(animals, size_words):
    is_animal=set(animals)
    is_size=set(size_words)
    size_names=[]
    for name in animals:
        words=name.split(" ")
        rest=[word for word in words if word not in is_size]
        if len(rest)==len(words):
            continue
        parts=[" ".join(rest[a:b]) for a in range(len(rest)) for b in range(a+1, len(rest)+1)]
        if not any(part in is_animal for part in parts):
            size_names.append(name)
    return size_names

# Takes a transcript. Returns a table of the animals found and how many times
# each was said. Each animal is removed once counted, so "tree frog" is not
# counted again as "frog".
def countAnimals(myString):
    size_words=readWordList("./SizeAdjectives.csv")
    search_list=readWordList("./animals_Sorted.csv")
    counts=[0]*len(search_list)
    # Plain words with single spaces: "zebra's" becomes "zebras"
    long_string=re.sub("['\u2018\u2019]", "", myString.lower())
    long_string=" "+re.sub(r'[^a-z0-9]+', ' ', long_string).strip()+" "

    # Names that need their size word
    for name in findSizeNames(search_list, size_words):
        long_string, times=removeWhole(long_string, name)
        if times>0:
            counts[search_list.index(name)]=times

    ##Remove size words so giant panda and panda aren't different animals
    for size_name in size_words:
        long_string=re.sub(" "+size_name+"(?= )", " ", long_string)

    # Every other animal, longest names first
    for x in range(len(search_list)):
        long_string, times=removeWhole(long_string, search_list[x])
        counts[x]=counts[x]+times
    df = pd.DataFrame({'Animals':search_list,'Count':counts})
    words_used=df.loc[df['Count']>0]
    return words_used


# Takes the table from countAnimals. Returns how many animals appear in both
# singular and plural form, such as "cat" and "cats".
def countPlurals(myDF_fromCountAnimals):   
    words_used=myDF_fromCountAnimals
    word=words_used['Animals'].tolist()
    words=words_used['Animals'].values.tolist()
    word = []
    plural = []
    
    for j in range(0, len(words)):
        modifiedWord = ""
        word.append(re.sub(r'[^A-Za-z0-9 ]+', '', str(words[j])).lower())
        i=word[j]
        if i.endswith("y"):
            modifiedWord = i[0:len(i) -1] + "ies"
        elif i.endswith("f"):
            modifiedWord = i[0:len(i) -1] + "ves"
        elif i.endswith("f"):
            modifiedWord = i[0:len(i) -2] + "ves"
        elif i.endswith("s") or i.endswith("x") or i.endswith("z") or i.endswith("ch") or i.endswith("sh"):
            modifiedWord = i + "es"
        elif i.endswith("us"):
            modifiedWord = i[0:len(i) -2] + "i"
        else:
            modifiedWord = i + "s"
        plural.append(modifiedWord)
    
    
    ##Add common irregulars to search for as plurals
    plural.append("mice")
    plural.append("geese")
    plural.append("oxen")
    plural.append("monkeys")
    plural.append("turkeys")
    
    ##If plural is in original, then setloss= setloss+1
    animals_set_loss=0
    for j in range(0, len(plural)):
        if(word.count(plural[j]))>0:
         #   print(plural[j])
         #   print(word.count(plural[j]))
            animals_set_loss=animals_set_loss+1
    return animals_set_loss

# ---- 3. TRANSCRIBE ----
# Audio is sent to Google's speech service. The later settings below replace
# the earlier ones for the same option.
sample_audio = sr.AudioFile(file_name+"_final.wav")

r = sr.Recognizer()
r.pause_threshold=5
r.energy_threshold = 500
r.energy_threshold = 50
r.pause_threshold = 0.1
r.phrase_threshold = 0.1
r.operation_timeout = None
r.non_speaking_duration = 0

with sample_audio as audio_file:
    r.adjust_for_ambient_noise(audio_file)
    audio_content = r.record(audio_file, duration=60)

# First transcript: the whole recording. show_all returns every alternative.
myStringWhole=r.recognize_google(audio_content,show_all=True)
print("Whole Unparsed Audio File:\n")
print(myStringWhole)


#reading from audio mp3 file
sound = AudioSegment.from_wav(file_name+"_final.wav")
# spliting audio files
audio_chunks = split_on_silence(sound, min_silence_len=800, silence_thresh=-40 )

# now recombine the chunks so that the parts are at least 90 sec long
# Chunks are joined until each is at least 30 seconds (30 * 1000 ms).
target_length = 30 * 1000
output_chunks = [audio_chunks[0]]
for chunk in audio_chunks[1:]:
    if len(output_chunks[-1]) < target_length:
        output_chunks[-1] += chunk
    else:
        # if the last output chunk is longer than the target length,
        # we can start a new one
        output_chunks.append(chunk)
#loop is used to iterate over the output list  https://www.codespeedy.com/split-audio-files-using-silence-detection-in-python/
#https://stackoverflow.com/questions/37725416/pydub-combine-split-on-silence-with-minimum-length-file-size
# Transcripts from each method. For each, the alternative with the most animals
# is kept. df collects every animal found by any method.
myString=[]
myStringUnpadded=[]
myStringPadded=[]
myStringMaxWhole=[]
df = pd.DataFrame()
for i, chunk in enumerate(output_chunks):
   output_file = "chunk{0}.wav".format(i)
   print("Exporting file", output_file)
   chunk.export(output_file, format="wav")
   # List of files for ffmpeg to join: six silences, the chunk, six silences.
   with open('cat.txt', 'w') as f:
       f.write('file silence.wav\n')
       f.write('file silence.wav\n')
       f.write('file silence.wav\n')
       f.write('file silence.wav\n')
       f.write('file silence.wav\n')
       f.write('file silence.wav\n')
       f.write('file ')
       f.write(output_file)
       f.write('\n')
       f.write('file silence.wav\n')
       f.write('file silence.wav\n')
       f.write('file silence.wav\n')
       f.write('file silence.wav\n')
       f.write('file silence.wav\n')
       f.write('file silence.wav\n')
   #ffmpeg -f concat -safe 0 -i mylist.txt -c copy output.wav 
   ffmpeg_command="/usr/local/bin/ffmpeg -y -f concat -safe 0 -i  cat.txt -c copy output.wav"
   stream = os.popen(ffmpeg_command)
   output = stream.read()
   output
   print("Length of Big Chunk",len(output_chunks[-1]))
   print(i)
   sample_audio = sr.AudioFile(output_file)
   #Unpadded Audio Test
   with sample_audio as audio_file:
       r.adjust_for_ambient_noise(audio_file)
       audio_content = r.record(audio_file)
   myString2=r.recognize_google(audio_content,show_all=True)
   myStringUnpaddedLength=[]
   for x in range(len(myString2['alternative'])):
       m2=countAnimals(myString2['alternative'][x]['transcript'])
       df=df.append(m2)
       myStringUnpaddedLength.append(len(m2))
   mymax=np.argmax(myStringUnpaddedLength)
   myStringUnpadded.append(myString2['alternative'][mymax]['transcript'])
   
#   output_chunks.export("long_chunk{0}.wav".format(i), format="wav")
 
   ##Padded Audio Test
   output_file="output.wav"
   sample_audio = sr.AudioFile(output_file)
   with sample_audio as audio_file:
       r.adjust_for_ambient_noise(audio_file)
       audio_content = r.record(audio_file)
   myString2=r.recognize_google(audio_content,show_all=True)
   myStringPaddedLength=[]
   #Find Animals in Whole Audio
   for x in range(len(myString2['alternative'])):
       m2=countAnimals(myString2['alternative'][x]['transcript'])
       df=df.append(m2)
       myStringPaddedLength.append(len(m2))
   mymax=np.argmax(myStringPaddedLength)
   myStringPadded.append(myString2['alternative'][mymax]['transcript'])
   
   ###WholeString Analyses
   myStringWholeLength=[]
   #Find animals in WholeString
   for x in range(len(myStringWhole['alternative'])):
       m2=countAnimals(myStringWhole['alternative'][x]['transcript'])
       print(m2)
       df=df.append(m2)
       myStringWholeLength.append(len(m2))
   mymax=np.argmax(myStringWholeLength)
   myStringMaxWhole.append(myStringWhole['alternative'][mymax]['transcript'])
   
   #Remove duplicates of items found in any of the 3 different transcription types:  Whole, Padded (Chunks), Unpadded(Chunks)
   # ---- 4. COMBINE THE THREE METHODS ----
   # Rows are keyed by position in the animal list, so repeats collapse here.
   animals=df.to_dict()
   new = pd.DataFrame.from_dict(animals)
   print("Total Animals Found")
   print(new)
   print("Artificial Duplicates from Transcripts:" )
   d=countPlurals(new)
   print(d)
   total_animals=len(new)-d
   print("This is the total number of animals found excluding duplicates")
   print(total_animals)

 
 #  myStringUnpadded.append(myString2)
#   output_chunks.export("long_chunk{0}.wav".format(i), format="wav")
   print("This is the string for Unpadded audio:\n")
   print(myStringUnpadded)
   print("This is the string for padded audio:\n")
   print(myStringPadded)
   print("Whole Unparsed Audio File:\n")
   print(myStringMaxWhole)
# chunk files saved as Output
# Use the longer of the unpadded and padded transcripts from here on.
myString1=" ".join(myStringUnpadded)
myString2=" ".join(myStringPadded)
if(len(myString1)>len(myString2)):
    myString=myString1
else:
    myString=myString2
    
    
##Search procedure: match animals to string.  
###Animal list must be sorted in order of length, so that zebra fish proceeds zebra or fish.  
##The code removes the animal word(s) once they are found, so that the word isn't counted accidentally as a duplicate for similar species named (tree frog, poisonous dart frog)


# ---- 5. CATEGORY PLUS MEMBER CHECK ----
# Each flag becomes 1 if both the category and a member were named. The flags
# are reported here. The score itself is adjusted later, in removeOverlaps().
dog_breed_repeat=0
bird_repeat=0
horse_repeat=0
snake_repeat=0
fish_repeat=0

words_used=new

##Check for setloss errors- saying dog and later German Shepherd, etc...  Going from category to specific names.
for x in range(len(words_used)):
    animal_name=list(words_used['Animals'])[x]
    animal_name=re.sub(r'[^A-Za-z0-9 ]+', '', str(animal_name).lower())
    
    if animal_name=="dog"or animal_name=="dogs":
        ##if "dog" found solo check if other dog words are there.
        ##Make sure dog, german shepherd aren't counted as 2.
        df = pd.read_csv('Doglist.csv')
        for y in range(len(words_used)):
             animal_name=list(words_used['Animals'])[y]
             animal_name=re.sub(r'[^A-Za-z0-9 ]+', '', str(animal_name).lower())
             #sports_games = df.loc[df['Genre'] == 'Sports']
             if sum(df['Breed']==animal_name)>0:
                print("Found a dog breed!  ",animal_name)
                dog_breed_repeat=1
    if animal_name=="bird"or animal_name=="birds":
        ##if "dog" found solo check if other dog words are there.
        ##Make sure dog, german shepherd aren't counted as 2.
        df = pd.read_csv('BirdList2.csv')
        for y in range(len(words_used)):
             animal_name=list(words_used['Animals'])[y]
             animal_name=re.sub(r'[^A-Za-z0-9 ]+', '', str(animal_name).lower())
             print(animal_name)
             #sports_games = df.loc[df['Genre'] == 'Sports']
             if sum(df['Breed']==animal_name)>0:
                print("Found a bird species!  ",animal_name)
                bird_repeat=1


    if animal_name=="horse"or animal_name=="horses":
        ##if "dog" found solo check if other dog words are there.
        ##Make sure dog, german shepherd aren't counted as 2.
        df = pd.read_csv('HorseList.csv')
        for y in range(len(words_used)):
             animal_name=list(words_used['Animals'])[y]
             animal_name=re.sub(r'[^A-Za-z0-9 ]+', '', str(animal_name).lower())
             print(animal_name)
             #sports_games = df.loc[df['Genre'] == 'Sports']
             if sum(df['Breed']==animal_name)>0:
                print("Found a horse breed!  ",animal_name)
                horse_repeat=1
    if animal_name=="snake" or animal_name=="snakes":
        ##if "dog" found solo check if other dog words are there.
        ##Make sure dog, german shepherd aren't counted as 2.
        df = pd.read_csv('SnakeList2.csv')
        for y in range(len(words_used)):
             animal_name=list(words_used['Animals'])[y]
             animal_name=re.sub(r'[^A-Za-z0-9 ]+', '', str(animal_name).lower())
             print(animal_name)
             #sports_games = df.loc[df['Genre'] == 'Sports']
             if sum(df['Breed']==animal_name)>0:
                print("Found a snake breed!  ",animal_name)
                snake_repeat=1               
    if animal_name=="fish" or animal_name=="fishes":
        ##if "dog" found solo check if other dog words are there.
        ##Make sure dog, german shepherd aren't counted as 2.
        df = pd.read_csv('FishList.csv')
        for y in range(len(words_used)):
             animal_name=list(words_used['Animals'])[y]
             animal_name=re.sub(r'[^A-Za-z0-9 ]+', '', str(animal_name).lower())
             print(animal_name)
             #sports_games = df.loc[df['Genre'] == 'Sports']
             if sum(df['Breed']==animal_name)>0:
                print("Found a fish breed!  ",animal_name)
                fish_repeat=1     
               
                


#Split the ANIMALS string into words using built-in function  - PLURAL CHECK
# CODE TO MAKE WORDS PLURAL https://stackoverflow.com/questions/67136413/convert-singular-words-in-a-list-into-plurals

##dog/dogs = set loss 
# ---- 6. PLURALS, REPEATS, AND OTHER WORDS ----
# Counts again from the single transcript chosen above.
words_used=countAnimals(myString)
word=words_used['Animals'].tolist()
words=words_used['Animals'].values.tolist()
word = []
plural = []

for j in range(0, len(words)):
    modifiedWord = ""
    word.append(re.sub(r'[^A-Za-z0-9 ]+', '', str(words[j])).lower())
    i=word[j]
    if i.endswith("y"):
        modifiedWord = i[0:len(i) -1] + "ies"
    elif i.endswith("f"):
        modifiedWord = i[0:len(i) -1] + "ves"
    elif i.endswith("f"):
        modifiedWord = i[0:len(i) -2] + "ves"
    elif i.endswith("s") or i.endswith("x") or i.endswith("z") or i.endswith("ch") or i.endswith("sh"):
        modifiedWord = i + "es"
    elif i.endswith("us"):
        modifiedWord = i[0:len(i) -2] + "i"
    else:
        modifiedWord = i + "s"
    plural.append(modifiedWord)


##Add common irregulars to search for as plurals
plural.append("mice")
plural.append("geese")
plural.append("oxen")
plural.append("monkeys")
plural.append("turkeys")

##If plural is in original, then setloss= setloss+1
animals_set_loss=0
for j in range(0, len(plural)):
    if(word.count(plural[j]))>0:
     #   print(plural[j])
     #   print(word.count(plural[j]))
        animals_set_loss=animals_set_loss+1

# Number of different animal words in the chosen transcript, before overlaps
# are removed. "cat, cats" is 2 here.
total_animals=sum(words_used['Count']>0)

# ---- ANIMALS SCORE: COUNT EACH ANIMAL ONCE ----
# Added December 29, 2026 at Dr. Anderson's request. Before this date the
# Animals Score was total_animals, so these overlaps earned extra points.
#   Rule 1. Singular and plural are one animal:       cat, cats            = 1
#           So are names that differ only in spaces:  blue jay, bluejays   = 1
#   Rule 2. All kinds of poodle are one animal:       poodle, toy poodle   = 1
#   Rule 3. A category is not counted when a member
#           of it was also named:                     dog, german shepherd = 1
#           Two members still count separately:       dog, beagle, boxer   = 2

# Plurals that do not follow a spelling rule
irregular_plurals={"mouse":"mice","goose":"geese","ox":"oxen"}

# Is the second word the plural of the first? Only true for a real pair, so
# "mice" said alone still counts.
def isPlural(one, many):
    if irregular_plurals.get(one)==many:
        return True
    if many==one+"s" or many==one+"es":
        return True
    if one.endswith("y") and many==one[:-1]+"ies":        # pony, ponies
        return True
    if one.endswith("f") and many==one[:-1]+"ves":        # wolf, wolves
        return True
    if one.endswith("us") and many==one[:-2]+"i":         # hippopotamus, hippopotami
        return True
    return False

# Takes the animal names found. Returns (names that count, names removed).
def removeOverlaps(names):
    # Rule 1: drop a plural when its singular was also said, and a name that
    # differs only in its spaces
    joined=[n.replace(" ","") for n in names]
    kept=[n for i, n in enumerate(names) if not any(isPlural(other,joined[i]) for other in joined) and joined[i] not in joined[:i]]

    # Rule 2: keep only the first poodle. "standard poodle" is found as "poodle".
    poodles=[n for n in kept if "poodle" in n.split() or "poodles" in n.split()]
    kept=[n for n in kept if n not in poodles[1:]]

    # Rule 3: drop the category word when one of its members was named
    categories=[(["dog","dogs"],"Doglist.csv"),
                (["bird","birds"],"BirdList2.csv"),
                (["horse","horses"],"HorseList.csv"),
                (["snake","snakes"],"SnakeList2.csv"),
                (["fish","fishes"],"FishList.csv")]
    for category_words, list_file in categories:
        if not any(n in category_words for n in kept):
            continue
        # Clean the list the same way as the animal names, then look for members.
        # The lists are mostly singular, so plurals are matched too.
        members=[re.sub(r'[^A-Za-z0-9 ]+', '', str(m).lower()).strip() for m in pd.read_csv(list_file)['Breed']]
        found=[n for n in kept if n not in category_words and any(n==m or isPlural(m,n) or isPlural(n,m) for m in members)]
        if found:
            kept=[n for n in kept if n not in category_words]

    return kept, [n for n in names if n not in kept]

# strip() removes stray spaces in the word lists, so "moth " and "moths" still match
animal_names=[re.sub(r'[^A-Za-z0-9 ]+', '', str(a)).lower().strip() for a in words_used['Animals']]
animals_counted, animals_overlapping=removeOverlaps(animal_names)
animals_score=len(animals_counted)
original_stdout = sys.stdout # Save a reference to the original standard output
txtfile=file_name.strip()+"_Animals_Score.txt"
print("Original Input Text:")
print(myString)
#print("Animals Named and Frequency:")
#print(df.loc[df['Count']>0])
#print("Total Animals including duplicates:", total_animals)
#print("Total Animals excluding duplicate set loss:", total_animals-animals_set_loss)
print("Total number of Dog + Breeds overlap (e.g. dog, ..., German shepherd):",dog_breed_repeat)
print("Total number of Bird + Species repeated (e.g: bird, ..., bluejay):",bird_repeat)
print("Total number of Horse + Breeds repeated (e.g: horse, ..., palomino):",horse_repeat)
print("Total number of Snake + Breeds repeated (e.g: snake, ..., boa):",snake_repeat)
print("Total number of Fish + Species repeated (e.g: fish, ..., cod):",fish_repeat)
#print("Set Loss Error:",len(long_string.split()))

###Set Loss Errors from Size Adjectives
#Animals set loss errors
animals_count=words_used['Count'].tolist()
string_list=myString.split()
dup_locations=[0]*len(string_list)
###Find Animals which were possibly repeated
for y in range(0,len(animals_count)):    
    if int(animals_count[y])>1:
       # print(y)
       # print("Possible duplicate word:", word[y])
       # print(word[y])
        for z in range(1,len(string_list)):
            if(word[y]==string_list[z]):
            #    print("Index of animal word in original string:", z)
                dup_locations[z]=1
                #print("Animal Word:",word[y])

#Extract animals which were repeated, along with the preceding word if the preceding word was a size adjective.
#Make size words into string
size_string=[]
file = open("./SizeAdjectives.csv", "r",encoding='utf-8-sig')
size_words = list(csv.reader(file, delimiter=","))
search_list=size_words
for x in range(len(search_list)):
    ##Get size word from list, remove extra characters, make lower.
    size_string.append(re.sub(r'[^A-Za-z0-9 ]+', '', str(search_list[x])).lower())

##Make string of adjective+animals
dup_string=[]

animals_setloss=0
for y in range(1,len(dup_locations)):
    if dup_locations[y]==1:
        if size_string.count(string_list[y-1].lower())>0:
            animals_setloss= animals_setloss + 1
            animal_str=string_list[y-1]+" "+string_list[y]
            dup_string.append(animal_str.lower())
dup_string_animal=dup_string
#Animals = total animals found - # plural overaps (e.g. cat, cats)
animals_tot=len(words_used)-animals_set_loss


##Number of repeats in adjective string: len(dup_string)-len(set(dup_string))
##Animals rep=total animals named - # unique adjective phrases - first occurance of all animals         
animals_rep= sum(words_used['Count']) -len(set(dup_string))-len(words_used['Count'])
##Animals set loss = # Animals Named - Animals rep 
animals_setloss=sum(words_used['Count']) -animals_tot

  #Set loss errors=  number of unique random words + # unique non-animal adjective words + #unique animal adjective words + animals plurals [animals_set_loss]?  

#make string of adjectives + useless words
###Set Loss Errors from Size Adjectives
#Non-animals set loss errors


#Converts the string into lowercase   
mystring = myString.strip();   
#Split the non-animals string into words using built-in function 
###TO DO:  REMOVE S AS WORD! 
words = mystring.split(" ");  
words2=[]
   
#Remove whitespace words
for i in range(0, len(words)):
    if len(words[i])>0:
        if words[i]!="s":
            if words[i]!="'s":
                if words[i]!="es":
                    words2.append(words[i])
        

non_animals_used=pd.value_counts(np.array(words2))



non_animals_count=words2
dup = {x for x in non_animals_count if non_animals_count.count(x) > 1}
# Words said more than once.
dup=list(dup)
string_list=myString.split()
dup_locations=[0]*len(string_list)
###Find Animals which were possibly repeated
for y in range(0,len(dup)):    
    for z in range(0,len(string_list)):
       # print(z)
       # print(y)
       # print(dup[y])
        if(dup[y]==string_list[z]):
            #print("Index of animal word in original string:", z)
            dup_locations[z]=1
          #  print("Non Animal Word:",dup[y])
##Make string of adjective+animals
dup_string=[]

##Make string of adjective+animals
for y in range(1,len(dup_locations)):
    if dup_locations[y]==1:
        if size_string.count(string_list[y-1].lower())>0:
            animal_str=string_list[y-1]+" "+string_list[y]
            dup_string.append(animal_str.lower())
     
        
# words2 holds every word in the transcript, animals included.
dup_non_animals=sum(non_animals_used)-len(non_animals_used)-len(set(dup_string))
set_loss_nonanimals=sum(non_animals_used)
# ---- 7. REPORT ----
# The same results are printed, then written to the score file.
print("List of non-animal words:")
print(words2)

print("Total number of animals named: ",total_animals)

print("Set Loss Errors from plurals (e.g. dogs, dog):",animals_set_loss)
print("Number of true animal duplicates:", animals_rep)
print("Total Set Loss from Animals:", animals_setloss)

print("Number of non-animal duplicates: ", dup_non_animals)
print("Number of non-animal SetLoss: ", set_loss_nonanimals)
print("Total Set Loss:",set_loss_nonanimals+animals_setloss)
print("Total Duplicates:",dup_non_animals+animals_rep)
print("Animals removed as overlaps:", animals_overlapping)
print("Animals Score: ", animals_score); 
print("Writing out results to:",txtfile)
original_stdout = sys.stdout # Save a reference to the original standard output

with open(txtfile, 'w') as f:
    sys.stdout = f # Change the standard output to the file we created.
    print('Animals Rating')
    print('-------------------------------------')
    print("Original Input Text:")
    print(myString)
    print("Total number of Dog + Breeds overlap (e.g. dog, ..., German shepherd):",dog_breed_repeat)
    print("Total number of Bird + Species repeated (e.g: bird, ..., bluejay):",bird_repeat)
    print("Total number of Horse + Breeds repeated (e.g: horse, ..., palomino):",horse_repeat)
    print("Total number of Snake + Breeds repeated (e.g: snake, ..., boa):",snake_repeat)
    print("Total number of Fish + Species repeated (e.g: fish, ..., cod):",fish_repeat)
    #print("Set Loss Error:",len(long_string.split()))
    print("List of non-animal words:", words2)
    print("List of Animal Words:\n", words_used)
    print("Total number of animals named: ",len(new))
    print("Set Loss Errors from plurals (e.g. dogs, dog):",animals_set_loss)
    print("Number of true animal duplicates:", animals_rep)
    print("Total Set Loss from Animals:", animals_setloss)

    print("Number of non-animal duplicates: ", dup_non_animals)
    print("Number of non-animal SetLoss: ", set_loss_nonanimals)
    print("Total Set Loss:",set_loss_nonanimals+animals_setloss)
    print("Total Duplicates:",dup_non_animals+animals_rep)
    print("Animals removed as overlaps:", animals_overlapping)
    print("Animals Score: ", animals_score); 

    sys.stdout = original_stdout # Reset the standard output to its original value
    
