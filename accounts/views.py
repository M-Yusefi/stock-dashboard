from django.contrib.auth import login as auth_login
from django.shortcuts import redirect, render

from .forms import LoginForm, RegisterForm


def register(request):
    if request.method == 'POST':
        form = RegisterForm(request.POST)

        if form.is_valid():
            form.save()
            return redirect('login')

    else:
        form = RegisterForm()

    return render(request, 'accounts/register.html', {'form': form})


def login(request):
    if request.method == 'POST':
        form = LoginForm(request, data=request.POST)

        if form.is_valid():
            auth_login(request, form.get_user())
            return redirect('/')

    else:
        form = LoginForm(request)

    return render(request, 'accounts/login.html', {'form': form})
