from django.urls import path
from .views import ReaderView

urlpatterns = [
    path('', ReaderView.as_view(), name='reader'),
]
