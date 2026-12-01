from .models import Role, User

def pitchers_for(user):
    pitchers = User.objects.filter(role=Role.PITCHER)
    if user.is_superuser or user.role == Role.ADMIN:
        return pitchers
    if user.role == Role.MANAGER and user.team_id is not None:
        return pitchers.filter(team_id=user.team_id)
    if user.role == Role.PITCHER:
        return pitchers.filter(pk = user.pk)
    return pitchers.none()