import sqlite3
import json
import csv
import io
import os
from datetime import datetime

DB_PATH = os.path.join(os.path.dirname(__file__), 'data', 'responses.db')

def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS responses (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL,
            gender TEXT NOT NULL,
            age_range TEXT NOT NULL,
            pins JSON NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    conn.commit()
    conn.close()

def save_response(name: str, email: str, gender: str, age_range: str, pins: list):
    conn = get_db_connection()
    cursor = conn.cursor()
    
    pins_json = json.dumps(pins, ensure_ascii=False)
    cursor.execute('''
        INSERT INTO responses (name, email, gender, age_range, pins, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
    ''', (name.strip(), email.strip(), gender.strip(), age_range.strip(), pins_json, datetime.now().isoformat()))
    
    response_id = cursor.lastrowid
    conn.commit()
    conn.close()
    return response_id

def get_all_responses():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM responses ORDER BY created_at DESC')
    rows = cursor.fetchall()
    conn.close()
    
    result = []
    for row in rows:
        item = dict(row)
        item['pins'] = json.loads(item['pins']) if item['pins'] else []
        result.append(item)
    return result

def get_analytics():
    responses = get_all_responses()
    total_count = len(responses)
    
    gender_counts = {}
    age_counts = {}
    all_pins = []
    
    for r in responses:
        # Gender stats
        g = r['gender']
        gender_counts[g] = gender_counts.get(g, 0) + 1
        
        # Age stats
        a = r['age_range']
        age_counts[a] = age_counts.get(a, 0) + 1
        
        # Accumulate pins for heatmap
        pins = r.get('pins', [])
        for pin in pins:
            all_pins.append({
                'view': pin.get('view', 'front'),
                'x': pin.get('x'),
                'y': pin.get('y'),
                'region': pin.get('region', 'Unspecified')
            })
            
    return {
        'total_responses': total_count,
        'gender_stats': gender_counts,
        'age_stats': age_counts,
        'pins': all_pins,
        'responses': responses
    }

def export_csv_data():
    responses = get_all_responses()
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Write header
    writer.writerow(['ID', 'ชื่อ/ชื่อเล่น', 'อีเมล', 'เพศ', 'ช่วงอายุ', 'จุดที่คัน (Pin Details)', 'จำนวนจุด', 'วันที่ตอบ'])
    
    for r in responses:
        pins_str = ", ".join([f"{p.get('view','front')}: ({p.get('region','-')})" for p in r.get('pins', [])])
        writer.writerow([
            r['id'],
            r['name'],
            r['email'],
            r['gender'],
            r['age_range'],
            pins_str,
            len(r.get('pins', [])),
            r['created_at']
        ])
        
    output.seek(0)
    return output.getvalue()

def clear_all_responses():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('DELETE FROM responses')
    cursor.execute('DELETE FROM sqlite_sequence WHERE name="responses"')
    conn.commit()
    conn.close()

if __name__ == '__main__':
    init_db()
    print("Database initialized successfully.")
