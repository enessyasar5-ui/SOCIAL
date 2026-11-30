"""Web Push (VAPID) anahtar cifti uretir ve .env'ye yazilacak satirlari basar.

Kullanim:  python scripts/generate-vapid-keys.py
Cikan iki satiri .env'ye ekle (GIT'E KOYMA). Anahtari degistirirsen tum kullanicilar
bildirimlere yeniden abone olmak zorunda kalir; yayindan sonra degistirme.
Gereken: pip install cryptography
"""
import base64

from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import ec


def b64url(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()


key = ec.generate_private_key(ec.SECP256R1())
private_scalar = key.private_numbers().private_value.to_bytes(32, "big")
public_point = key.public_key().public_bytes(serialization.Encoding.X962, serialization.PublicFormat.UncompressedPoint)

print(f"APP_PUSH_VAPID_PUBLIC_KEY={b64url(public_point)}")
print(f"APP_PUSH_VAPID_PRIVATE_KEY={b64url(private_scalar)}")
