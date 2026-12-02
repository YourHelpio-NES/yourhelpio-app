import type { AllowedFileType, FileUploadConfig } from './upload.type';

export function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)}KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
}

export function validateFile(file: File, config: FileUploadConfig): string | null {
  if (file.size === 0) return `Файл «${file.name}» порожній.`;
  const sizeMb = file.size / (1024 * 1024);
  if (sizeMb >= config.maxSizeMb) {
    return `Файл «${file.name}» має бути меншим за ${config.maxSizeMb} МБ.`;
  }
  const extension = file.name.split('.').pop()?.toLowerCase();
  if (!extension || !['pdf', 'docx'].includes(extension)) {
    return `Файл «${file.name}» має непідтримуваний формат. Оберіть PDF або DOCX.`;
  }
  if (file.type && !config.allowedTypes.includes(file.type as AllowedFileType)) {
    return `Тип файла «${file.name}» не відповідає підтримуваним форматам.`;
  }
  return null;
}

export function getFileIcon(file: File): 'docs' | 'pdf' | 'image' | 'link' | 'generic' {
  if (file.type === 'text/uri-list') return 'link';
  if (file.type.includes('pdf')) return 'pdf';
  if (file.type.includes('word') || file.name.endsWith('.docx') || file.name.endsWith('.doc'))
    return 'docs';
  if (file.type.includes('image')) return 'image';
  return 'generic';
}

export function getFileIconByText(file: string): 'docs' | 'pdf' | 'image' | 'link' | 'generic' {
  if (file === 'text/uri-list') return 'link';
  if (file.includes('pdf')) return 'pdf';
  if (file.includes('word') || file.endsWith('.docx') || file.endsWith('.doc')) return 'docs';
  if (file.includes('image')) return 'image';
  return 'generic';
}
