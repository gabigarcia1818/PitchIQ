from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    health,
    RegisterView,
    LoginView,
    MeView,
    PitcherOutingViewSet,
    PitcherDailyCheckInViewSet,
    StaffPitcherListView,
    HighRiskAlertViewSet,
    TeamCreateView,
    TeamListView,
    PitcherViewSet,
)


router = DefaultRouter()
router.register(r"outings", PitcherOutingViewSet, basename="outing")
router.register(
    r"daily-check-ins",
    PitcherDailyCheckInViewSet,
    basename="daily-check-in"
)
router.register(r"high-risk-alerts", HighRiskAlertViewSet, basename="high-risk-alert")
router.register(r"pitchers", PitcherViewSet, basename="pitcher")

urlpatterns = [
    path("health/", health),
    path("auth/register/", RegisterView.as_view()),
    path("auth/login/", LoginView.as_view()),
    path("auth/refresh/", TokenRefreshView.as_view()),
    path("auth/me/", MeView.as_view()),
    path("", include(router.urls)),
    path("staff/pitchers/", StaffPitcherListView.as_view()),
    path("teams/create/", TeamCreateView.as_view()),
    path("teams/", TeamListView.as_view()),
]
