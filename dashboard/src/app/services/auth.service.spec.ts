import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { AuthService, AuthResponse } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        AuthService,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
    localStorage.clear();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should call register API', () => {
    const mockEmail = 'test@example.com';
    const mockPassword = 'password123';

    service.register(mockEmail, mockPassword).subscribe(response => {
      expect(response.message).toBe('User registered successfully');
    });

    const req = httpMock.expectOne('http://localhost:5000/api/auth/register');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email: mockEmail, password: mockPassword });
    req.flush({ message: 'User registered successfully' });
  });

  it('should log in and save token/user to localStorage', () => {
    const mockEmail = 'test@example.com';
    const mockPassword = 'password123';
    const mockResponse: AuthResponse = {
      message: 'Login successful',
      token: 'jwt-mock-token',
      user: { id: 1, email: mockEmail }
    };

    service.login(mockEmail, mockPassword).subscribe(response => {
      expect(response.token).toBe('jwt-mock-token');
      expect(localStorage.getItem('token')).toBe('jwt-mock-token');
      expect(JSON.parse(localStorage.getItem('user') || '{}')).toEqual({ id: 1, email: mockEmail });
    });

    const req = httpMock.expectOne('http://localhost:5000/api/auth/login');
    expect(req.request.method).toBe('POST');
    req.flush(mockResponse);
  });

  it('should clear token and user info on logout', () => {
    localStorage.setItem('token', 'some-token');
    localStorage.setItem('user', JSON.stringify({ id: 1, email: 'test@example.com' }));

    service.logout();

    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
  });

  it('should return correct authentication status', () => {
    expect(service.isAuthenticated()).toBeFalse();

    localStorage.setItem('token', 'some-token');
    expect(service.isAuthenticated()).toBeTrue();
  });
});
