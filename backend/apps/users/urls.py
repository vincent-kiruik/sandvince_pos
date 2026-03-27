from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import LoginView, LogoutView, MeView, UserListCreateView, UserDetailView

urlpatterns = [
    # Auth
    path('login/',          LoginView.as_view(),       name='login'),
    path('logout/',         LogoutView.as_view(),      name='logout'),
    path('token/refresh/',  TokenRefreshView.as_view(),name='token_refresh'),
    path('me/',             MeView.as_view(),           name='me'),

    # User management (admin only)
    path('',                UserListCreateView.as_view(), name='user_list_create'),
    path('<int:pk>/',       UserDetailView.as_view(),     name='user_detail'),

    path('users/', UserListCreateView.as_view()),
    path('users/<int:pk>/', UserDetailView.as_view()),
]