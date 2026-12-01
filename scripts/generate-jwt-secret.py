"""JWT imza anahtari (APP_JWT_SECRET) uretir: 64 bayt rastgele, URL-guvenli.

Kullanim:  python scripts/generate-jwt-secret.py   -> ciktiyi .env'ye ekle (GIT'E KOYMA).
Anahtari degistirince tum acik oturumlar duser; kullanicilar yeniden giris yapar.
"""
import secrets

print(f"APP_JWT_SECRET={secrets.token_urlsafe(64)}")
