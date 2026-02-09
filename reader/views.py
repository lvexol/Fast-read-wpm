from django.http import JsonResponse
from django.shortcuts import render
from django.views import View
from django.views.generic import TemplateView
from pypdf import PdfReader


class ReaderView(TemplateView):
    template_name = 'reader/index.html'


class UploadPDFView(View):
    def post(self, request, *args, **kwargs):
        if not request.FILES.get('pdf_file'):
            return JsonResponse({'error': 'No file provided'}, status=400)

        pdf_file = request.FILES['pdf_file']
        try:
            reader = PdfReader(pdf_file)
            text = ""
            for page in reader.pages:
                text += page.extract_text()
            
            if not text:
                return JsonResponse({'error': 'Could not extract text from PDF.'}, status=400)

            return JsonResponse({'text': text})
        except Exception as e:
            return JsonResponse({'error': str(e)}, status=500)
