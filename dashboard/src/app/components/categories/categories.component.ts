import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { CategoryService, Category } from '../../services/category.service';

@Component({
  selector: 'app-categories',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './categories.component.html',
  styleUrls: ['./categories.component.css']
})
export class CategoriesComponent implements OnInit {
  categories: Category[] = [];
  loading = false;
  showModal = false;
  modalTitle = '';
  categoryForm: FormGroup;
  selectedCategory: Category | null = null;
  errorMessage = '';
  successMessage = '';

  constructor(
    private fb: FormBuilder,
    private categoryService: CategoryService
  ) {
    this.categoryForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]]
    });
  }

  ngOnInit(): void {
    this.loadCategories();
  }

  loadCategories(): void {
    this.loading = true;
    this.categoryService.getCategories().subscribe({
      next: (data) => {
        this.categories = data;
        this.loading = false;
      },
      error: (err) => {
        this.errorMessage = 'Failed to load categories. Please try again.';
        this.loading = false;
      }
    });
  }

  openAddModal(): void {
    this.selectedCategory = null;
    this.modalTitle = 'Add New Category';
    this.categoryForm.reset();
    this.errorMessage = '';
    this.showModal = true;
  }

  openEditModal(category: Category): void {
    this.selectedCategory = category;
    this.modalTitle = 'Edit Category';
    this.categoryForm.patchValue({ name: category.name });
    this.errorMessage = '';
    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
    this.categoryForm.reset();
    this.errorMessage = '';
  }

  saveCategory(): void {
    if (this.categoryForm.invalid) {
      this.categoryForm.markAllAsTouched();
      return;
    }

    const { name } = this.categoryForm.value;
    this.errorMessage = '';

    if (this.selectedCategory) {
      // Edit
      this.categoryService.updateCategory(this.selectedCategory.id, name).subscribe({
        next: () => {
          this.successMessage = 'Category updated successfully!';
          this.loadCategories();
          this.closeModal();
          this.clearSuccess();
        },
        error: (err) => {
          this.errorMessage = err.error?.message || 'Failed to update category.';
        }
      });
    } else {
      // Add
      this.categoryService.createCategory(name).subscribe({
        next: () => {
          this.successMessage = 'Category created successfully!';
          this.loadCategories();
          this.closeModal();
          this.clearSuccess();
        },
        error: (err) => {
          this.errorMessage = err.error?.message || 'Failed to create category.';
        }
      });
    }
  }

  deleteCategory(category: Category): void {
    if (!confirm(`Are you sure you want to delete the category "${category.name}"?`)) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    this.categoryService.deleteCategory(category.id).subscribe({
      next: () => {
        this.successMessage = `Category "${category.name}" deleted successfully!`;
        this.loadCategories();
        this.clearSuccess();
      },
      error: (err) => {
        this.errorMessage = err.error?.message || `Failed to delete category "${category.name}".`;
      }
    });
  }

  private clearSuccess(): void {
    setTimeout(() => {
      this.successMessage = '';
    }, 3000);
  }
}
