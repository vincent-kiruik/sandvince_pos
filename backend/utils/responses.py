from rest_framework.response import Response
from rest_framework import status


def success_response(data=None, message=None, status_code=status.HTTP_200_OK):
    payload = {'success': True}
    if message:
        payload['message'] = message
    if data is not None:
        payload['data'] = data
    return Response(payload, status=status_code)


def error_response(message, errors=None, status_code=status.HTTP_400_BAD_REQUEST):
    payload = {'success': False, 'message': message}
    if errors:
        payload['errors'] = errors
    return Response(payload, status=status_code)


def not_found_response(resource='Resource'):
    return Response(
        {'success': False, 'message': f'{resource} not found.'},
        status=status.HTTP_404_NOT_FOUND
    )


def unauthorized_response():
    return Response(
        {'success': False, 'message': 'You do not have permission to perform this action.'},
        status=status.HTTP_403_FORBIDDEN
    )