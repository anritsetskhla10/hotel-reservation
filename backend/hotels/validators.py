from django.core.exceptions import ValidationError
from django.db import transaction
from PIL import Image, UnidentifiedImageError

MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024
MAX_IMAGE_DIMENSION = 6000
ALLOWED_IMAGE_FORMATS = {'JPEG', 'PNG', 'WEBP'}
MAX_GALLERY_PHOTOS = 15


# ატვირთული სურათის ზომის, ფორმატისა და გარჩევადობის შემოწმება
def validate_uploaded_image(file):
    if getattr(file, 'size', 0) > MAX_IMAGE_SIZE_BYTES:
        raise ValidationError('ფოტოს ზომა არ უნდა აღემატებოდეს 5 მბ-ს.')

    position = file.tell() if hasattr(file, 'tell') else None
    try:
        with Image.open(file) as image:
            image_format = (image.format or '').upper()
            width, height = image.size
            image.verify()
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError) as error:
        raise ValidationError('ატვირთეთ სწორი ფორმატის სურათი.') from error
    finally:
        if position is not None and hasattr(file, 'seek'):
            file.seek(position)

    if image_format not in ALLOWED_IMAGE_FORMATS:
        raise ValidationError('დაშვებულია მხოლოდ JPEG, PNG და WEBP ფორმატები.')

    if width > MAX_IMAGE_DIMENSION or height > MAX_IMAGE_DIMENSION:
        raise ValidationError(
            f'სურათის ზომა არ უნდა აღემატებოდეს {MAX_IMAGE_DIMENSION}x{MAX_IMAGE_DIMENSION} პიქსელს.'
        )


# ძველი ფაილის წაშლა ტრანზაქციის დადასტურების შემდეგ
def schedule_file_delete(field_file):
    if not field_file or not field_file.name:
        return

    storage = field_file.storage
    file_name = field_file.name

    def _delete():
        if storage.exists(file_name):
            storage.delete(file_name)

    transaction.on_commit(_delete)
