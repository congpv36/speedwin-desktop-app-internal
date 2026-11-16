import React from 'react'
import * as Slider from '@radix-ui/react-slider'

const cn = (...classes: (string | undefined)[]) => classes.filter(Boolean).join(' ')

interface RangeSliderProps {
  label: string
  value: number
  onChange: (value: number[]) => void
}

const RangeSlider = ({ label, value, onChange }: RangeSliderProps) => {
  const theme = 'blue'

  const themeClasses = {
    blue: '#00359E',
    green: '#14B800',
    purple: '#7F56D9'
  }

  const thumbClasses = {
    blue: 'border-[#00359E] data-[state=open]:ring-[#00359E]',
    green: 'border-[#14B800] data-[state=open]:ring-[#14B800]',
    purple: 'border-[#7F56D9] data-[state=open]:ring-[#7F56D9]'
  }

  return (
    <div className="flex items-center mt-3 overflow-hidden">
      <div className="flex-shrink-0  w-[300px] whitespace-nowrap">
        <p className="text-sm font-semibold ">
          <span className="w-[80px] inline-block"> {label}</span>
          <span
            className={cn(
              'ml-3',
              theme === 'blue'
                ? 'text-[#00359E]'
                : theme === 'green'
                  ? 'text-[#14B800]'
                  : 'text-[#7F56D9]'
            )}
          >
            {value}
          </span>
        </p>
      </div>
      <div className="w-[400px] flex items-center flex-shrink-0 overflow-hidden">
        <p className="text-xs font-semibold text-gray-400 mr-3 whitespace-nowrap">0</p>

        <div className="flex-1 flex items-center relative min-w-0">
          <div className="flex-1 relative mx-1 min-w-0">
            <Slider.Root
              className="relative flex items-center select-none touch-none w-full h-5"
              value={[value]}
              onValueChange={onChange}
              max={7}
              min={0}
              step={1}
            >
              <Slider.Track className="bg-gray-400 relative grow rounded-full h-[6px]">
                <Slider.Range
                  className="absolute rounded-full h-full"
                  style={{ backgroundColor: themeClasses[theme] }}
                />
              </Slider.Track>
              <Slider.Thumb
                className={cn(
                  'block w-5 h-5 bg-white rounded-full border-2 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 cursor-pointer',
                  thumbClasses[theme]
                )}
                aria-label="Volume"
              />
            </Slider.Root>
          </div>
        </div>
        <p className="text-xs font-semibold text-gray-400 ml-3 whitespace-nowrap">7</p>
      </div>
    </div>
  )
}

export default React.memo(RangeSlider)
