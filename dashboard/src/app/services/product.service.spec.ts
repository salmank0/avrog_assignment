import { TestBed } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { ProductService, ProductResponse } from './product.service';

describe('ProductService', () => {
  let service: ProductService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ProductService,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });
    service = TestBed.inject(ProductService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should fetch products with correct query parameters', () => {
    const mockResponse: ProductResponse = {
      totalItems: 1,
      totalPages: 1,
      currentPage: 1,
      limit: 10,
      products: [
        {
          id: 1,
          uniqueId: 'prod-001',
          name: 'Test Product',
          price: 99.99,
          image: null,
          categoryId: 2,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
      ]
    };

    service.getProducts(1, 10, 'price', 'ASC', 'test').subscribe(res => {
      expect(res.products.length).toBe(1);
      expect(res.products[0].name).toBe('Test Product');
    });

    const req = httpMock.expectOne(req => 
      req.url === 'http://localhost:5000/api/products' &&
      req.params.get('page') === '1' &&
      req.params.get('limit') === '10' &&
      req.params.get('sortBy') === 'price' &&
      req.params.get('sortOrder') === 'ASC' &&
      req.params.get('search') === 'test'
    );
    expect(req.request.method).toBe('GET');
    req.flush(mockResponse);
  });

  it('should create product with FormData image payload', () => {
    const name = 'New Product';
    const price = 49.99;
    const categoryId = 3;
    const file = new File([''], 'test.png', { type: 'image/png' });

    service.createProduct(name, price, categoryId, file).subscribe(product => {
      expect(product.name).toBe(name);
    });

    const req = httpMock.expectOne('http://localhost:5000/api/products');
    expect(req.request.method).toBe('POST');
    expect(req.request.body instanceof FormData).toBeTrue();
    const body = req.request.body as FormData;
    expect(body.get('name')).toBe(name);
    expect(body.get('price')).toBe(price.toString());
    expect(body.get('categoryId')).toBe(categoryId.toString());
    expect(body.get('image')).toBe(file);
    req.flush({ id: 2, name, price, categoryId, image: '/uploads/images/test.png', uniqueId: 'uid-2' });
  });

  it('should upload CSV using FormData', () => {
    const file = new File([''], 'products.csv', { type: 'text/csv' });

    service.uploadCSV(file).subscribe(res => {
      expect(res.jobId).toBe('job-123');
    });

    const req = httpMock.expectOne('http://localhost:5000/api/products/bulk-upload');
    expect(req.request.method).toBe('POST');
    expect(req.request.body instanceof FormData).toBeTrue();
    const body = req.request.body as FormData;
    expect(body.get('file')).toBe(file);
    req.flush({ message: 'Bulk upload started', jobId: 'job-123', status: 'PENDING' });
  });
});
