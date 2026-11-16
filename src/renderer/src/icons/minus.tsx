import PropTypes from 'prop-types'

const Minus = ({ className }) => (
  <svg
    className={`${className}`}
    width="11"
    height="2"
    viewBox="0 0 11 2"
    fill="none"
    xmlns="http://www.w3.org/2000/svg "
  >
    <path
      d="M0.835022 0.834961H10.1684"
      stroke="#A4A7AE"
      strokeWidth="1.67"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)
Minus.propTypes = {
  className: PropTypes.string
}

export default Minus
