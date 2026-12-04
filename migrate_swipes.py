"""Non-destructive MySQL 8 migration; stop the app and back up first."""
from sqlalchemy import text
from database import engine

with engine.connect() as db:
    checks = db.execute(text("""SELECT tc.CONSTRAINT_NAME, cc.CHECK_CLAUSE
        FROM information_schema.TABLE_CONSTRAINTS tc JOIN information_schema.CHECK_CONSTRAINTS cc
        ON tc.CONSTRAINT_SCHEMA=cc.CONSTRAINT_SCHEMA AND tc.CONSTRAINT_NAME=cc.CONSTRAINT_NAME
        WHERE tc.TABLE_SCHEMA=DATABASE() AND tc.TABLE_NAME='restaurant_swipes' AND tc.CONSTRAINT_TYPE='CHECK'""")).all()
    for name, clause in checks:
        if 'swipe_type' in clause.lower():
            db.execute(text('ALTER TABLE restaurant_swipes DROP CHECK `' + name.replace('`','``') + '`'))
    db.execute(text('ALTER TABLE restaurant_swipes MODIFY swipe_type VARCHAR(32) NOT NULL'))
    db.execute(text("""ALTER TABLE restaurant_swipes ADD CONSTRAINT ck_swipe_type CHECK
        (swipe_type IN ('liked','disliked','havent_been_interested','havent_been_not_interested','havent_been'))"""))
    db.commit()
print('Swipe migration complete. Legacy choices remain neutral.')
