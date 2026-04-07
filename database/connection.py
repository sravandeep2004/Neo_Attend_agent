import mysql.connector
from dbutils.pooled_db import PooledDB
from config import Config

# Global Connection Pool
db_pool = None

def get_db_pool():
    """Initializes and returns the global connection pool"""
    global db_pool
    if db_pool is None:
        try:
            print("Initializing MySQL Connection Pool (DBUtils)...")
            db_pool = PooledDB(
                creator=mysql.connector,  # Using mysql.connector backend
                maxconnections=10,        # Maximum 10 connections
                mincached=2,              # Keep at least 2 connections open
                maxcached=5,              # Max cached connections
                maxusage=None,            # Unlimited queries per connection
                blocking=True,            # Block and wait if pool is full instead of crashing
                ping=1,                   # Ping the server before returning connection to ensure it's alive
                host=Config.MYSQL_HOST,
                port=Config.MYSQL_PORT,
                user=Config.MYSQL_USER,
                password=Config.MYSQL_PASSWORD,
                database=Config.MYSQL_DB
            )
        except Exception as err:
            print(f"Error creating pool: {err}")
            return None
    return db_pool

def get_db_connection(database=None):
    """
    Returns a database connection.
    - If database matches Config.MYSQL_DB, returns a POOLED connection.
    - If database is None or different, returns a standard unpooled connection.
    """
    if database is None:
        try:
             return mysql.connector.connect(
                host=Config.MYSQL_HOST,
                port=Config.MYSQL_PORT,
                user=Config.MYSQL_USER,
                password=Config.MYSQL_PASSWORD
            )
        except mysql.connector.Error as err:
            print(f"Error connecting to MySQL (No DB): {err}")
            return None
            
    if database == Config.MYSQL_DB:
        pool = get_db_pool()
        if not pool: return None
        try:
            # DBUtils uses .connection() instead of .get_connection()
            conn = pool.connection()
            return conn
        except Exception as err:
            print(f"Error getting connection from pool: {err}")
            return None
            
    return mysql.connector.connect(
        host=Config.MYSQL_HOST,
        port=Config.MYSQL_PORT,
        user=Config.MYSQL_USER,
        password=Config.MYSQL_PASSWORD,
        database=database
    )
