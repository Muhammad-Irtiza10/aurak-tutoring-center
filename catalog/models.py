from django.db import models
from django.conf import settings

class Language(models.Model):
    name = models.CharField(max_length=64, unique=True)
    def __str__(self): return self.name

class Course(models.Model):
    code = models.CharField(max_length=16, unique=True)
    name = models.CharField(max_length=120)
    department = models.CharField(max_length=120, blank=True)
    def __str__(self): return f"{self.code} - {self.name}"

class TutorLanguage(models.Model):
    tutor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, limit_choices_to={'role':'TUTOR'})
    language = models.ForeignKey(Language, on_delete=models.CASCADE)
    class Meta: unique_together = ('tutor','language')

class StudentLanguagePreference(models.Model):
    student = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, limit_choices_to={'role':'STUDENT'})
    language = models.ForeignKey(Language, on_delete=models.CASCADE)
    class Meta: unique_together = ('student','language')

class Teaches(models.Model):
    tutor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, limit_choices_to={'role':'TUTOR'})
    course = models.ForeignKey(Course, on_delete=models.CASCADE)
    class Meta: unique_together = ('tutor','course')
