from django import forms
from django.contrib.auth.forms import UserCreationForm, AuthenticationForm
from django.contrib.auth.models import User


class RegisterForm(UserCreationForm):

    """Registratieformulier: de standaardvelden van Django plus een verplicht e-mailadres."""

    email = forms.EmailField(required=True)

    class Meta:
        """Koppelt het formulier aan het User-model en bepaalt de velden en hun opmaak."""

        model = User
        fields = ['username', 'email', 'password1', 'password2']

        widgets = {
            'username': forms.TextInput(attrs={
                'class': 'form-control', 
                'placeholder': 'Username'
            }),
            'email': forms.EmailInput(attrs={
                'class': 'form-control',
                'placeholder': 'Email address'
            }),
        }

    def __init__(self, *args, **kwargs):
        """Geeft de twee wachtwoordvelden een CSS-class en een voorbeeldtekst."""
        super().__init__(*args, **kwargs)

        self.fields['password1'].widget.attrs.update({
            'class': 'form-control',
            'placeholder': 'Password'
        })

        self.fields['password2'].widget.attrs.update({
            'class': 'form-control',
            'placeholder': 'Confirm password'
        })


    def clean_email(self):
        """Weigert een e-mailadres dat al bij een ander account hoort."""
        email = self.cleaned_data['email']

        if User.objects.filter(email=email).exists():
            raise forms.ValidationError(
                "This email address is already registered."
            )

        return email


class LoginForm(AuthenticationForm):

    """Inlogformulier van Django, met eigen opmaak voor de velden."""

    def __init__(self, *args, **kwargs):
        """Geeft beide invoervelden een CSS-class en een voorbeeldtekst."""
        super().__init__(*args, **kwargs)

        self.fields['username'].widget.attrs.update({
            'class': 'form-control',
            'placeholder': 'Username'
        })

        self.fields['password'].widget.attrs.update({
            'class': 'form-control',
            'placeholder': 'Password'
        })


