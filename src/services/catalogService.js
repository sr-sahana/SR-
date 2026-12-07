import { createTableCrud } from './crudHelper';

export const brandLinesService = createTableCrud('brand_lines', { column: 'sort_order', ascending: true });
export const categoriesService = createTableCrud('categories', { column: 'display_order', ascending: true });
export const suppliersService = createTableCrud('suppliers', { column: 'name', ascending: true });
export const sizesService = createTableCrud('sizes', { column: 'sort_order', ascending: true });
export const coloursService = createTableCrud('colours', { column: 'sort_order', ascending: true });
