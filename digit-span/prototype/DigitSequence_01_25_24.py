# ==========================================================================
# DIGIT SPAN: PYTHON PROTOTYPE (January 25, 2024, stopping rule updated
# December 29, 2026)
# ==========================================================================
# Kept for reference. The website version is ../digit-span.js and follows the
# rules in digit_span_test() below.
#
# Change approved by Dr. Anderson: digit_span_test() now uses the standard
# stopping rule. It used to stop after two errors in total. It also reports
# forward and reverse points, and the score is out of the trials given, not
# twice that number. All other code is the original.
#
# Runs in a terminal with a microphone and speakers. Speaks random digits,
# listens to the answer, transcribes it with Google, and scores it.
# ==========================================================================
#runfile('/Users/ariana/Dropbox/NEAProposal/NEA//Users/ariana/Dropbox/NEAProposal/NEA/DigitSpan/DigitSequence_01_25_24.py', wdir='/Users/ariana/.spyder-py3')
##Needs python 3.6 running- later versions are incompatible with pyttsx3 library being called.
##To do: isn't correctly checking if answer is right?  Google speech is hearing correctly but matching up incorrectly.  Fix me.  Likely has to do with transition to recognize_google from recognize_sphynx
import time
import pyttsx3
import speech_recognition as sr
import re
import random
import csv
import pandas as pd
import numpy as np
import sys
from pydub import AudioSegment
from pydub.silence import split_on_silence
# pip install py3-tts pyaudio



# Speech recognition settings. Later lines replace earlier ones.
recognizer = sr.Recognizer()
r = sr.Recognizer()
r.pause_threshold=5
r.energy_threshold = 500
r.energy_threshold = 50
r.pause_threshold = 0.1
r.phrase_threshold = 0.1
r.operation_timeout = None
r.non_speaking_duration = 0

# Not used by the test: digits 0 to 9. See generate_sequence() below.
def generate_digit_sequence(length):
    return [random.randint(0, 9) for _ in range(length)]

# Speak the forward instruction, then the digits.
def speak_sequence(sequence):
    engine = pyttsx3.init()
    """ RATE"""
    #rate = engine.getProperty('rate')  # getting details of current speaking rate
    engine.setProperty('rate', 150)  # setting up new voice rate
    engine.say("Memorize the sequence, and repeat it back:")
    for digit in sequence:
        engine.say(str(digit))
        time.sleep(0.5)  # Add a short pause between digits
    engine.runAndWait()
    
# Speak the reverse instruction, then the digits.
def speak_sequence_reverse(sequence):
    engine = pyttsx3.init()
    """ RATE"""
    engine.setProperty('rate', 150)  # setting up new voice rate
    engine.say("Memorize the sequence, and repeat in reverse:")
    for digit in sequence:
        engine.say(str(digit))
        time.sleep(0.5)  # Add a short pause between digits
    engine.runAndWait()

def clear_screen():
    # Clear the console screen (works on Windows and Unix-like systems)
    import os
    os.system('cls' if os.name == 'nt' else 'clear')

# Not used by the test: typed answers instead of speech.
def get_user_input(length, reverse=False):
    message = "Enter the {}-digit sequence{}: ".format(
        length, " in reverse order" if reverse else "")
    user_input = input(message)
    return [int(digit) for digit in user_input if digit.isdigit()]

# Not used by the test: turns words such as "three" into 3. Because it is not
# called, an answer transcribed as words is marked wrong.
def convert_text_numbers_to_numeric(input_string):
    text_numbers = {
        'zero': 0,
        'one': 1,
        'won': 1,
        'two': 2,
        'to': 2,
        'too': 2,
        'three': 3,
        'four': 4,
        'for': 4,
        'five': 5,
        'six': 6,
        'seven': 7,
        'eight': 8,
        'nine': 9
        # Add more as needed
    }

    words = input_string.lower().split()
    numeric_values = []

    for word in words:
        if word in text_numbers:
            numeric_values.append(text_numbers[word])

    return numeric_values

# Beep, then record until the speaker stops.
def record_audio():
    with sr.Microphone() as source:
        print('\a')
        audio = recognizer.listen(source)
    return audio

# Send the audio to Google and return the text. The second request, after the
# try block, stops the program if the speech was not understood.
def recognize_speech(audio):
    #sr.adjust_for_ambient_noise(audio)

    try:
        #text = recognizer.recognize_sphinx(audio)
        text = r.recognize_google(audio)
        print(f"You said: {text}")
    except sr.UnknownValueError:
        print("Sorry, I couldn't understand that.")
    except sr.RequestError:
        print("Sorry, there was an error processing your request.")
    
    myStringWhole=r.recognize_google(audio)
    return myStringWhole
# Digits used by the test: random, 1 to 9, repeats allowed.
def generate_sequence(length):
    return [random.randint(1, 9) for _ in range(length)]

# Give one trial. Returns 1 if the answer is right, 0 if not.
def run_trial(length, reverse):
    digit_sequence = generate_sequence(length)
    print(digit_sequence)
    if reverse:
        speak_sequence_reverse(digit_sequence)
        expected = digit_sequence[::-1]
    else:
        speak_sequence(digit_sequence)
        expected = digit_sequence
    audio = record_audio()
    user_input = recognize_speech(audio)
    if user_input == "".join(str(x) for x in expected):
        print("Correct! One point earned.")
        return 1
    print("Incorrect! No points earned.")
    return 0

# The test: two forward then two reverse trials at each length, starting at 3.
# One point per correct answer.
# Standard stopping rule: a direction ends when both of its trials at one
# length are wrong. The other direction continues until the same happens.
def digit_span_test():
    print("Welcome to the Digit Span Test!")

    trials_per_direction = 2  # Trials at each length, in each direction
    scores = {"forward": 0, "reverse": 0}
    active = ["forward", "reverse"]  # Directions still going
    trials = 0
    n = 3  # Initial sequence length

    while active:
        passed = []
        for direction in active:
            correct = 0
            for _ in range(trials_per_direction):
                correct += run_trial(n, direction == "reverse")
                trials += 1
            scores[direction] += correct
            if correct > 0:
                passed.append(direction)
            else:
                print("Both {} trials missed at length {}. The {} part is finished.".format(direction, n, direction))
        active = passed
        n += 1

    # Display final score
    score = scores["forward"] + scores["reverse"]
    print("\nDigit Span Test completed! Your final score is {} out of {}.".format(score, trials))
    print("Forward: {}. Reverse: {}.".format(scores["forward"], scores["reverse"]))
    return score

if __name__ == "__main__":
    digit_span_test()

