import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Category } from './category.service';

export interface Product {
  id: number;
  uniqueId: string;
  name: string;
  price: number;
  image: string | null;
  categoryId: number;
  category?: Category;
  createdAt: string;
  updatedAt: string;
}

export interface ProductResponse {
  totalItems: number;
  totalPages: number;
  currentPage: number;
  limit: number;
  products: Product[];
}

export interface BulkUploadStatus {
  id: string;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  totalRecords: number;
  processedRecords: number;
  progressPercent: number;
  errors: Array<{ row: number; data: any; message: string }> | null;
  createdAt: string;
  updatedAt: string;
}

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  private apiUrl = 'http://localhost:5000/api/products';

  constructor(private http: HttpClient) {}

  getProducts(
    page: number = 1,
    limit: number = 10,
    sortBy: string = 'createdAt',
    sortOrder: string = 'DESC',
    search: string = ''
  ): Observable<ProductResponse> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString())
      .set('sortBy', sortBy)
      .set('sortOrder', sortOrder);

    if (search.trim() !== '') {
      params = params.set('search', search);
    }

    return this.http.get<ProductResponse>(this.apiUrl, { params });
  }

  getProductById(id: number): Observable<Product> {
    return this.http.get<Product>(`${this.apiUrl}/${id}`);
  }

  createProduct(name: string, price: number, categoryId: number, imageFile: File | null): Observable<Product> {
    const formData = new FormData();
    formData.append('name', name.trim());
    formData.append('price', price.toString());
    formData.append('categoryId', categoryId.toString());
    if (imageFile) {
      formData.append('image', imageFile);
    }
    return this.http.post<Product>(this.apiUrl, formData);
  }

  updateProduct(id: number, name: string, price: number, categoryId: number, imageFile: File | null): Observable<Product> {
    const formData = new FormData();
    formData.append('name', name.trim());
    formData.append('price', price.toString());
    formData.append('categoryId', categoryId.toString());
    if (imageFile) {
      formData.append('image', imageFile);
    }
    return this.http.put<Product>(`${this.apiUrl}/${id}`, formData);
  }

  deleteProduct(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${id}`);
  }

  uploadCSV(file: File): Observable<{ message: string; jobId: string; status: string }> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<{ message: string; jobId: string; status: string }>(`${this.apiUrl}/bulk-upload`, formData);
  }

  getBulkUploadStatus(jobId: string): Observable<BulkUploadStatus> {
    return this.http.get<BulkUploadStatus>(`${this.apiUrl}/bulk-upload/status/${jobId}`);
  }

  downloadReport(): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/report`, { responseType: 'blob' });
  }
}
