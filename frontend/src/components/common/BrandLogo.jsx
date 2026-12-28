import logo from '../../assets/images/prescripta.png';

export default function BrandLogo() {
  return (
    <span className="prescripta-logo">
      <img src={logo} width="2172" height="724" alt="Prescripta — Medical Prescription Management" />
      <img className="prescripta-logo-dark-wordmark" src={logo} width="2172" height="724" alt="" aria-hidden="true" />
    </span>
  );
}
