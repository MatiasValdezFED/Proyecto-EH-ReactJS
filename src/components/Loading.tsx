/** Indicador de carga para los `loading.tsx` de las rutas. */
export default function Loading() {
  return (
    <div className="loading">
      <div className="spinner-border text-dark" role="status">
        <span className="visually-hidden">Cargando...</span>
      </div>
    </div>
  );
}
