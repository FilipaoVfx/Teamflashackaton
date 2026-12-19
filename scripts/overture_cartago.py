"""Descarga los lugares (POIs) de Overture Maps del casco urbano de Cartago.

Uso: python scripts/overture_cartago.py [release]
Requiere: pip install duckdb
Salida: public/data/places-cartago.json  [[lon, lat, categoria, nombre], ...]
"""
import duckdb, json, sys, pathlib

REL = sys.argv[1] if len(sys.argv) > 1 else "2026-10-21.0"
BBOX = (-75.95, 4.715, -75.88, 4.775)  # xmin, ymin, xmax, ymax (casco urbano)
out = pathlib.Path(__file__).resolve().parent.parent / "public" / "data" / "places-cartago.json"

con = duckdb.connect()
con.sql("INSTALL httpfs; LOAD httpfs; INSTALL spatial; LOAD spatial; SET s3_region='us-west-2';")
rows = con.sql(f"""
  SELECT round(ST_X(geometry), 6), round(ST_Y(geometry), 6),
         coalesce(basic_category, taxonomy.primary, 'otro'), coalesce(names.primary, '')
  FROM read_parquet('s3://overturemaps-us-west-2/release/{REL}/theme=places/type=place/*', hive_partitioning=1)
  WHERE bbox.xmin > {BBOX[0]} AND bbox.xmax < {BBOX[2]} AND bbox.ymin > {BBOX[1]} AND bbox.ymax < {BBOX[3]}
    AND coalesce(operating_status, 'open') <> 'permanently_closed'
""").fetchall()
out.write_text(json.dumps({"release": REL, "source": "Overture Maps Foundation (CDLA-Permissive-2.0 / ODbL)", "places": [list(r) for r in rows]}, ensure_ascii=False), encoding="utf-8")
print(len(rows), "lugares ->", out)
