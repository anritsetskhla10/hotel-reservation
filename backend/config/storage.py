import posixpath
import uuid

import cloudinary
import cloudinary.uploader
import cloudinary.utils
from django.core.files.storage import Storage
from django.utils.deconstruct import deconstructible


# Cloudinary მედია საცავი ატვირთული სურათებისთვის
@deconstructible
class CloudinaryMediaStorage(Storage):
    folder_prefix = 'darchi'

    def _public_id_from_name(self, name):
        clean = name.replace('\\', '/').lstrip('/')
        stem, _ = posixpath.splitext(clean)
        return stem

    def _save(self, name, content):
        clean = name.replace('\\', '/').lstrip('/')
        directory, filename = posixpath.split(clean)
        stem, _ = posixpath.splitext(filename)
        unique_stem = f'{stem}_{uuid.uuid4().hex[:8]}'
        public_id = posixpath.join(self.folder_prefix, directory, unique_stem)

        if hasattr(content, 'seek'):
            content.seek(0)

        result = cloudinary.uploader.upload(
            content,
            resource_type='image',
            public_id=public_id,
            overwrite=False,
            unique_filename=False,
        )
        uploaded_id = result['public_id']
        image_format = result.get('format')
        return f'{uploaded_id}.{image_format}' if image_format else uploaded_id

    def delete(self, name):
        if not name:
            return
        public_id = self._public_id_from_name(name)
        cloudinary.uploader.destroy(
            public_id,
            resource_type='image',
            invalidate=True,
        )

    def exists(self, name):
        return False

    def url(self, name):
        url, _ = cloudinary.utils.cloudinary_url(
            name,
            resource_type='image',
            secure=True,
        )
        return url
