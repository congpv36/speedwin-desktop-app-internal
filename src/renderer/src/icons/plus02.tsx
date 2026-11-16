import PropTypes from 'prop-types'

const Plus02 = ({ className }) => (
  <svg
    className={`${className}`}
    width="11"
    height="11"
    viewBox="0 0 11 11"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      d="M5.50169 0.834961V10.1683M0.835022 5.50163H10.1684"
      stroke="#A4A7AE"
      strokeWidth="1.67"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)
Plus02.propTypes = {
  className: PropTypes.string
}

export default Plus02
