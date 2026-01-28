from .base import *

DEBUG = True
ALLOWED_HOSTS = ALLOWED_HOSTS or ["*"]
CORS_ALLOW_ALL_ORIGINS = True
CSRF_TRUSTED_ORIGINS = CSRF_TRUSTED_ORIGINS or ["http://localhost", "http://127.0.0.1"]
