/** Rutas del panel de administración. Sin dependencias de servidor: las usa también el cliente. */

/** Login de la administradora (EH-65). */
export const ADMIN_LOGIN_PATH = "/admin/login";

/** Inicio del panel: adónde se va después de ingresar. */
export const ADMIN_HOME = "/admin";

/** Cuenta de la administradora: cambiar la contraseña y cerrar sesión (EH-68). */
export const ADMIN_ACCOUNT_PATH = "/admin/cuenta";

/** Lista de productos del panel (EH-71). */
export const ADMIN_PRODUCTS_PATH = "/admin/productos";

/** Alta de un producto (EH-72). */
export const ADMIN_NEW_PRODUCT_PATH = "/admin/productos/nuevo";

/** Parámetro con el que la lista se entera de que se acaba de cargar un producto (muestra el aviso). */
export const PRODUCT_CREATED_PARAM = "creado";

/** Parámetro con el que la lista se entera de que se acaban de guardar cambios en un producto. */
export const PRODUCT_UPDATED_PARAM = "editado";

/** Parámetro con el que la lista se entera de que se acaba de eliminar un producto (EH-74). */
export const PRODUCT_DELETED_PARAM = "eliminado";

/** Edición de un producto (EH-73). */
export const adminEditProductPath = (id: string) =>
  `/admin/productos/${encodeURIComponent(id)}/editar`;
