import re
import unicodedata
from fastapi import HTTPException

BLOCKED_WORDS = {'fuck', 'fucking', 'fucked', 'fucker', 'shit', 'shitty', 'bullshit', 'bitch', 'bitches', 'asshole', 'cunt', 'motherfucker', 'bastard', 'dickhead'}

def contains_profanity(comment):
    normalized = unicodedata.normalize('NFKC', comment or '').casefold()
    return bool(set(re.findall(r'\w+', normalized)) & BLOCKED_WORDS)

def validate_comment(comment):
    if contains_profanity(comment):
        raise HTTPException(422, 'Please remove inappropriate language from your review.')
