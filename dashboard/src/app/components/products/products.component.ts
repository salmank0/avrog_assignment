import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { ProductService, Product, BulkUploadStatus } from '../../services/product.service';
import { CategoryService, Category } from '../../services/category.service';

@Component({
  selector: 'app-products',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './products.component.html',
  styleUrls: ['./products.component.css']
})
export class ProductsComponent implements OnInit, OnDestroy {
  // Product List State
  products: Product[] = [];
  categories: Category[] = [];
  loadingProducts = false;
  totalItems = 0;
  totalPages = 0;
  currentPage = 1;
  limit = 10;
  sortBy = 'createdAt';
  sortOrder = 'DESC';
  search = '';

  // Product Form Modal State
  showProductModal = false;
  productModalTitle = '';
  productForm: FormGroup;
  selectedProduct: Product | null = null;
  selectedImageFile: File | null = null;
  imagePreviewUrl: string | null = null;

  // Bulk Upload State
  selectedCsvFile: File | null = null;
  uploadingCsv = false;
  currentJobId: string | null = null;
  uploadStatus: BulkUploadStatus | null = null;
  pollIntervalId: any = null;

  // Report State
  downloadingReport = false;

  // Alert Notifications
  errorMessage = '';
  successMessage = '';

  constructor(
    private fb: FormBuilder,
    private productService: ProductService,
    private categoryService: CategoryService
  ) {
    this.productForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      price: [0, [Validators.required, Validators.min(0.01)]],
      categoryId: ['', [Validators.required]],
    });
  }

  ngOnInit(): void {
    this.loadCategories();
    this.loadProducts();
  }

  ngOnDestroy(): void {
    this.stopStatusPolling();
  }

  // --- CRUD API HANDLERS ---

  loadCategories(): void {
    this.categoryService.getCategories().subscribe({
      next: (data) => {
        this.categories = data;
      },
      error: (err) => {
        console.error('Error loading categories:', err);
      }
    });
  }

  loadProducts(): void {
    this.loadingProducts = true;
    this.productService.getProducts(
      this.currentPage,
      this.limit,
      this.sortBy,
      this.sortOrder,
      this.search
    ).subscribe({
      next: (res) => {
        this.products = res.products;
        this.totalItems = res.totalItems;
        this.totalPages = res.totalPages;
        this.loadingProducts = false;
      },
      error: (err) => {
        this.errorMessage = 'Failed to load products.';
        this.loadingProducts = false;
      }
    });
  }

  // --- SEARCH AND SORT ---

  onSearch(): void {
    this.currentPage = 1;
    this.loadProducts();
  }

  clearSearch(): void {
    this.search = '';
    this.currentPage = 1;
    this.loadProducts();
  }

  togglePriceSort(): void {
    this.sortBy = 'price';
    this.sortOrder = this.sortOrder === 'ASC' ? 'DESC' : 'ASC';
    this.currentPage = 1;
    this.loadProducts();
  }

  // --- PAGINATION ---

  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.loadProducts();
    }
  }

  onLimitChange(): void {
    this.currentPage = 1;
    this.loadProducts();
  }

  // --- PRODUCT FORM MODAL ---

  openAddModal(): void {
    this.selectedProduct = null;
    this.productModalTitle = 'Add New Product';
    this.productForm.reset({ price: 0, categoryId: '' });
    this.selectedImageFile = null;
    this.imagePreviewUrl = null;
    this.errorMessage = '';
    this.showProductModal = true;
  }

  openEditModal(product: Product): void {
    this.selectedProduct = product;
    this.productModalTitle = 'Edit Product';
    this.productForm.patchValue({
      name: product.name,
      price: product.price,
      categoryId: product.categoryId
    });
    this.selectedImageFile = null;
    this.imagePreviewUrl = product.image ? `http://localhost:5000${product.image}` : null;
    this.errorMessage = '';
    this.showProductModal = true;
  }

  closeProductModal(): void {
    this.showProductModal = false;
    this.productForm.reset();
    this.selectedImageFile = null;
    this.imagePreviewUrl = null;
    this.errorMessage = '';
  }

  onImageSelected(event: any): void {
    const file = event.target.files?.[0];
    if (file) {
      this.selectedImageFile = file;
      const reader = new FileReader();
      reader.onload = () => {
        this.imagePreviewUrl = reader.result as string;
      };
      reader.readAsDataURL(file);
    }
  }

  saveProduct(): void {
    if (this.productForm.invalid) {
      this.productForm.markAllAsTouched();
      return;
    }

    const { name, price, categoryId } = this.productForm.value;
    this.errorMessage = '';

    if (this.selectedProduct) {
      // Edit
      this.productService.updateProduct(
        this.selectedProduct.id,
        name,
        price,
        categoryId,
        this.selectedImageFile
      ).subscribe({
        next: () => {
          this.successMessage = 'Product updated successfully!';
          this.loadProducts();
          this.closeProductModal();
          this.clearSuccess();
        },
        error: (err) => {
          this.errorMessage = err.error?.message || 'Failed to update product.';
        }
      });
    } else {
      // Create
      this.productService.createProduct(
        name,
        price,
        categoryId,
        this.selectedImageFile
      ).subscribe({
        next: () => {
          this.successMessage = 'Product created successfully!';
          this.loadProducts();
          this.closeProductModal();
          this.clearSuccess();
        },
        error: (err) => {
          this.errorMessage = err.error?.message || 'Failed to create product.';
        }
      });
    }
  }

  deleteProduct(product: Product): void {
    if (!confirm(`Are you sure you want to delete the product "${product.name}"?`)) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    this.productService.deleteProduct(product.id).subscribe({
      next: () => {
        this.successMessage = `Product "${product.name}" deleted successfully!`;
        this.loadProducts();
        this.clearSuccess();
      },
      error: (err) => {
        this.errorMessage = err.error?.message || `Failed to delete product "${product.name}".`;
      }
    });
  }

  // --- BULK CSV UPLOAD AND STATUS POLLING ---

  onCsvSelected(event: any): void {
    const file = event.target.files?.[0];
    if (file) {
      this.selectedCsvFile = file;
    }
  }

  uploadCsv(): void {
    if (!this.selectedCsvFile) return;

    this.uploadingCsv = true;
    this.errorMessage = '';
    this.successMessage = '';
    this.uploadStatus = null;
    this.stopStatusPolling();

    this.productService.uploadCSV(this.selectedCsvFile).subscribe({
      next: (res) => {
        this.successMessage = 'CSV upload started in background.';
        this.currentJobId = res.jobId;
        this.selectedCsvFile = null;
        // Start polling the status of the job
        this.startStatusPolling(res.jobId);
      },
      error: (err) => {
        this.uploadingCsv = false;
        this.errorMessage = err.error?.message || 'Failed to trigger bulk upload.';
      }
    });
  }

  startStatusPolling(jobId: string): void {
    this.pollIntervalId = setInterval(() => {
      this.productService.getBulkUploadStatus(jobId).subscribe({
        next: (status) => {
          this.uploadStatus = status;
          if (status.status === 'COMPLETED' || status.status === 'FAILED') {
            this.stopStatusPolling();
            this.uploadingCsv = false;
            this.loadProducts(); // reload list with newly uploaded products

            if (status.status === 'COMPLETED') {
              if (status.errors && status.errors.length > 0) {
                this.errorMessage = `Bulk upload finished with errors. Success count: ${status.processedRecords - status.errors.length}/${status.totalRecords}`;
              } else {
                this.successMessage = `Bulk upload completed successfully! ${status.processedRecords} products imported.`;
              }
            } else {
              this.errorMessage = 'Bulk upload job failed completely.';
            }
          }
        },
        error: (err) => {
          console.error('Error polling job status:', err);
          this.stopStatusPolling();
          this.uploadingCsv = false;
        }
      });
    }, 1000);
  }

  stopStatusPolling(): void {
    if (this.pollIntervalId) {
      clearInterval(this.pollIntervalId);
      this.pollIntervalId = null;
    }
  }

  // --- REPORT GENERATION DOWNLOAD ---

  downloadReport(): void {
    this.downloadingReport = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.productService.downloadReport().subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'products_report.csv';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        this.downloadingReport = false;
        this.successMessage = 'Product report downloaded successfully!';
        this.clearSuccess();
      },
      error: (err) => {
        console.error('Error downloading report:', err);
        this.errorMessage = 'Failed to generate product report CSV.';
        this.downloadingReport = false;
      }
    });
  }

  // --- UTILITIES ---

  private clearSuccess(): void {
    setTimeout(() => {
      this.successMessage = '';
    }, 4000);
  }
}
