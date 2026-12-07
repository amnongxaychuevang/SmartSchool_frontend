import { getErrorMessage } from '../utils/errors';

/**
 * Helpers shared by the library pages (borrow desk, catalogue, loans, categories):
 * names in the reader's language and the API's library errors translated.
 */
export function useLibrary() {
  const { locale, t } = useI18n();
  const f = useFormat();

  const pick = (lo?: string | null, en?: string | null) => (locale.value === 'lo' ? lo || en : en || lo) || '';
  const bookTitle = (b: { titleLo?: string | null; titleEn?: string | null } | null | undefined) => pick(b?.titleLo, b?.titleEn);
  const categoryName = (c: { nameLo?: string | null; nameEn?: string | null } | null | undefined) => pick(c?.nameLo, c?.nameEn);
  const formatDate = (value: string | null | undefined) => (value ? f.date(value) : '—');

  /** The API's library errors, in the reader's language. */
  function libraryError(err: unknown): string {
    const msg = getErrorMessage(err, t('common.error'));
    if (msg === 'Card not found') return t('library.err_card_not_found');
    if (msg.startsWith('Card is ')) return t('library.err_card_inactive');
    if (msg === 'No copies available for borrowing') return t('library.err_no_copies');
    if (msg === 'Student not found') return t('library.err_student_not_found');
    if (msg === 'A category with this name already exists') return t('library.err_category_exists');
    const onLoan = /^(\d+) copies of this book are still on loan$/.exec(msg);
    if (onLoan) return t('library.err_book_on_loan', { count: Number(onLoan[1]) });
    const belowLoans = /^(\d+) copies are on loan; the total cannot be lower than that$/.exec(msg);
    if (belowLoans) return t('library.err_total_below_loans', { count: Number(belowLoans[1]) });
    return msg;
  }

  /** For confirm dialogs: show the translated error inside the dialog. */
  async function orLibraryError(action: () => Promise<unknown>) {
    try {
      await action();
    } catch (err) {
      throw new Error(libraryError(err), { cause: err });
    }
  }

  return { pick, bookTitle, categoryName, formatDate, libraryError, orLibraryError };
}

/** Rows per page on the library lists. */
export const LIBRARY_PAGE_SIZE = 20;
