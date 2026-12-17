import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { ConfirmService } from '../../core/confirm.service';
import { LibraryService } from '../../core/library.service';
import { Member } from '../../core/models';
import { ToastService } from '../../core/toast.service';

@Component({
  selector: 'app-members',
  imports: [ReactiveFormsModule],
  templateUrl: './members.html',
})
export class MembersComponent implements OnInit {
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly fb = inject(FormBuilder);
  readonly library = inject(LibraryService);

  readonly members = this.library.members;
  readonly loading = signal(false);
  readonly searchValue = signal(this.library.membersQuery());
  readonly formOpen = signal(false);
  readonly editing = signal<Member | null>(null);
  readonly saving = signal(false);
  readonly formError = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(160)]],
    phone: ['', [Validators.maxLength(30)]],
  });

  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  ngOnInit(): void {
    void this.reload();
  }

  async reload(): Promise<void> {
    this.loading.set(true);
    try {
      await this.library.refreshAll();
    } catch (error) {
      this.toast.error((error as Error).message);
    } finally {
      this.loading.set(false);
    }
  }

  onSearch(value: string): void {
    this.searchValue.set(value);
    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
    }
    this.searchTimer = setTimeout(() => {
      this.library.membersQuery.set(value.trim());
      this.loading.set(true);
      this.library
        .loadMembers()
        .catch((error: Error) => this.toast.error(error.message))
        .finally(() => this.loading.set(false));
    }, 300);
  }

  openCreate(): void {
    this.editing.set(null);
    this.formError.set(null);
    this.form.reset({ name: '', email: '', phone: '' });
    this.formOpen.set(true);
  }

  openEdit(member: Member): void {
    this.editing.set(member);
    this.formError.set(null);
    this.form.reset({
      name: member.name,
      email: member.email,
      phone: member.phone ?? '',
    });
    this.formOpen.set(true);
  }

  close(): void {
    this.formOpen.set(false);
    this.editing.set(null);
    this.formError.set(null);
  }

  async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    const payload = {
      name: value.name.trim(),
      email: value.email.trim(),
      phone: value.phone.trim() || null,
    };
    const current = this.editing();
    this.saving.set(true);
    this.formError.set(null);
    try {
      if (current) {
        await this.library.updateMember(current.id, payload);
        this.toast.ok('تم تحديث بيانات العضو');
      } else {
        await this.library.createMember(payload);
        this.toast.ok('تمت إضافة العضو');
      }
      this.close();
      await this.library.refreshAll();
    } catch (error) {
      this.formError.set((error as Error).message);
    } finally {
      this.saving.set(false);
    }
  }

  async remove(member: Member): Promise<void> {
    const confirmed = await this.confirm.ask(`حذف العضو "${member.name}"؟`);
    if (!confirmed) {
      return;
    }
    try {
      await this.library.deleteMember(member.id);
      this.toast.ok('تم حذف العضو');
      await this.library.refreshAll();
    } catch (error) {
      this.toast.error((error as Error).message);
    }
  }
}
