import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { ConfirmService } from '../../core/confirm.service';
import { debounce } from '../../core/debounce';
import { LibraryService } from '../../core/library.service';
import { createLoader } from '../../core/loader';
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
  private readonly library = inject(LibraryService);
  private readonly loader = createLoader((message) => this.toast.error(message));

  readonly members = this.library.members;
  readonly loading = this.loader.loading;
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

  private readonly search = debounce(() => {
    this.library.membersQuery.set(this.searchValue().trim());
    void this.loader.run(this.library.loadMembers());
  });

  ngOnInit(): void {
    void this.reload();
  }

  async reload(): Promise<void> {
    await this.loader.run(this.library.refreshAll());
  }

  onSearch(value: string): void {
    this.searchValue.set(value);
    this.search();
  }

  /** Opens the form for a new member (null) or to edit an existing member. */
  open(member: Member | null = null): void {
    this.editing.set(member);
    this.formError.set(null);
    this.form.reset({
      name: member?.name ?? '',
      email: member?.email ?? '',
      phone: member?.phone ?? '',
    });
    this.formOpen.set(true);
  }

  close(): void {
    this.formOpen.set(false);
    this.editing.set(null);
    this.formError.set(null);
  }

  async submit(): Promise<void> {
    this.trimFields();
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
        this.toast.ok('Member updated successfully');
      } else {
        await this.library.createMember(payload);
        // Clear any active search so the newly added member is visible in the table.
        this.library.membersQuery.set('');
        this.searchValue.set('');
        this.toast.ok('Member added successfully');
      }
      this.close();
      await this.reload();
    } catch (error) {
      this.formError.set((error as Error).message);
    } finally {
      this.saving.set(false);
    }
  }

  /** Removes surrounding spaces before validation so valid data is not rejected. */
  private trimFields(): void {
    for (const key of ['name', 'email', 'phone'] as const) {
      const control = this.form.controls[key];
      const value = control.value.trim();
      if (value !== control.value) {
        control.setValue(value);
      }
    }
  }

  async remove(member: Member): Promise<void> {
    if (!(await this.confirm.ask(`Delete member "${member.name}"?`))) {
      return;
    }
    try {
      await this.library.deleteMember(member.id);
      this.toast.ok('Member deleted successfully');
      await this.reload();
    } catch (error) {
      this.toast.error((error as Error).message);
    }
  }
}
