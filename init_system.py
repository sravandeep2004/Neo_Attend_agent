from database.schema import init_schema
from database.seed import seed_data

print("=== NEOATTEND INITIALIZATION ===")
init_schema()
seed_data()
print("=== SYSTEM READY ===")
