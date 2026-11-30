"""ESHOT durak listesini Izmir Acik Veri servisinden indirip src/main/resources/data/eshot-duraklar.csv'yi yeniler.

Kullanim (proje kokunde):  python scripts/update-eshot-stops.py
Kaynak: https://acikveri.bizizmir.com/dataset/eshot-otobus-duraklari (Izmir Buyuksehir Belediyesi Acik Veri Lisansi)
"""
import datetime
import json
import pathlib
import urllib.request

URL = "https://acikveriwapi.izmir.bel.tr/AcikVeriEshot/Duraklar/DuraklariGetir"
OUT = pathlib.Path(__file__).resolve().parent.parent / "src/main/resources/data/eshot-duraklar.csv"


def clean(value):
    return (value or "").replace(";", ",").replace("\n", " ").strip()


def main():
    with urllib.request.urlopen(URL, timeout=60) as response:
        data = json.load(response)["Data"]

    rows, seen = [], set()
    for stop in data:
        try:
            lat = float(stop["X_Koordinati"].replace(",", "."))
            lng = float(stop["y_koordinati"].replace(",", "."))
        except (AttributeError, ValueError):
            continue
        if not (37.5 < lat < 39.6 and 26.0 < lng < 28.6):
            continue  # Izmir disi / hatali koordinat
        code = int(stop.get("DurakKodu") or 0)
        key = (code, round(lat, 6), round(lng, 6))
        if key in seen:
            continue
        seen.add(key)
        rows.append([code, clean(stop.get("DurakAdi")), f"{lat:.6f}", f"{lng:.6f}",
                     clean(stop.get("YolAdi")), clean(stop.get("IlceAdi"))])

    today = datetime.date.today().isoformat()
    with OUT.open("w", encoding="utf-8", newline="\n") as file:
        file.write("# ESHOT otobus duraklari. Kaynak: Izmir Buyuksehir Belediyesi Acik Veri Portali (acikveri.bizizmir.com,\n")
        file.write(f"# veri seti \"eshot-otobus-duraklari\"), Izmir Buyuksehir Belediyesi Acik Veri Lisansi. Indirme: {today}.\n")
        file.write("# Guncellemek icin: scripts/update-eshot-stops.py\n")
        file.write("kod;ad;enlem;boylam;yol;ilce\n")
        for row in rows:
            file.write(";".join(map(str, row)) + "\n")
    print(f"{len(rows)} durak yazildi -> {OUT}")


if __name__ == "__main__":
    main()
