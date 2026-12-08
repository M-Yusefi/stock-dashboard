from django.contrib.auth import login as auth_login
from django.shortcuts import redirect, render

from .forms import LoginForm, RegisterForm


def register(request):
    """Toont het registratieformulier en maakt bij geldige invoer een account aan.
    Daarna gaat de gebruiker naar de inlogpagina.
    """
    if request.method == 'POST':
        form = RegisterForm(request.POST)

        if form.is_valid():
            form.save()
            return redirect('login')

    else:
        form = RegisterForm()

    return render(request, 'accounts/register.html', {'form': form})


def login(request):
    """Toont het inlogformulier en logt de gebruiker in bij juiste gegevens.
    Daarna gaat de gebruiker naar de startpagina.
    """
    if request.method == 'POST':
        form = LoginForm(request, data=request.POST)

        if form.is_valid():
            auth_login(request, form.get_user())
            return redirect('/')

    else:
        form = LoginForm(request)

    return render(request, 'accounts/login.html', {'form': form})
