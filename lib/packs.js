// Un pack est disponible si le pack, sa voiture et son logement le sont
export const packAvailable = (p) => {
  if (p.status !== 'disponible') return false;
  const carOk  = !p.car_id      || (p.car && p.car.available !== false);
  const propOk = !p.property_id || (p.property && (p.property.status || 'disponible') === 'disponible');
  return carOk && propOk;
};
