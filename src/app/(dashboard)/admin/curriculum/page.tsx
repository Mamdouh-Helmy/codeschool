// src/app/(dashboard)/admin/curriculum/page.tsx
import CurriculumAdmin from '@/components/Admin/CurriculumAdmin';
import CurriculumCategoriesManager from '@/components/Admin/CurriculumCategoriesManager';

export default function CurriculumPage() {
  return (
    <div className="space-y-6">
      <CurriculumCategoriesManager />
      <CurriculumAdmin />
    </div>
  );
}