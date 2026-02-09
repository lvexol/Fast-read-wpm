from django.urls import path
from .views import ReaderView, UploadPDFView

urlpatterns = [
    path('', ReaderView.as_view(), name='reader'),
    path('upload/', UploadPDFView.as_view(), name='upload_pdf'),
]
