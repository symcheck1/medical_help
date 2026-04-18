import sqlite3

conn = sqlite3.connect("database.db")
cursor = conn.cursor()

def column_exists(table, column):
    cursor.execute(f"PRAGMA table_info({table})")
    columns = [col[1] for col in cursor.fetchall()]
    return column in columns

# Fix messages table
if not column_exists("messages", "created_at"):
    print("Adding created_at to messages...")
    cursor.execute("""
        ALTER TABLE messages 
        ADD COLUMN created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    """)

# Fix users table (optional)
if not column_exists("users", "created_at"):
    print("Adding created_at to users...")
    cursor.execute("""
        ALTER TABLE users 
        ADD COLUMN created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    """)

# Indexes
cursor.execute("CREATE INDEX IF NOT EXISTS idx_messages_sender ON messages(sender_id)")
cursor.execute("CREATE INDEX IF NOT EXISTS idx_messages_receiver ON messages(receiver_id)")

conn.commit()
conn.close()

print("Schema fix completed.")
