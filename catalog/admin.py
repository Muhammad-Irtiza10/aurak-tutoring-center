from django.contrib import admin
from .models import Language, Course, TutorLanguage, StudentLanguagePreference, Teaches
admin.site.register(Language)
admin.site.register(Course)
admin.site.register(TutorLanguage)
admin.site.register(StudentLanguagePreference)
admin.site.register(Teaches)
