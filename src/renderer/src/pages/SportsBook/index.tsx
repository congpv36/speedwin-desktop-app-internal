import { useTranslation } from 'react-i18next'
import { NavLink, Outlet } from 'react-router-dom'

import AddSportsBook from '@renderer/components/SportsBook/AddSportsBook'
import QuickActions from '@renderer/components/SportsBook/QuickActions'
import BookOpen from '@renderer/icons/book-open'

import { SPORTS_BOOK_LIST } from '@shared/renderer/constants'

export default function SportsBook() {
  const { t } = useTranslation('main')

  return (
    <div className="w-full bg-layout-color h-[calc(100vh-75px)]">
      <div className="h-full flex flex-col">
        <div className="border-t border-b border-border-default py-[7px] px-[16px]">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-1">
              <BookOpen className={'size-4'} />
              <p className="text-sm font-medium">{t('sports_books')}</p>
            </div>
            <div className="flex justify-between items-center gap-2">
              <p className="text-sm">{t('sports_books')}</p>
              <div className=" border border-border-default rounded-[8px] flex gap-[3px] bg-[#FAFAFA] text-[#717680]  items-center">
                {SPORTS_BOOK_LIST.map(({ id, number }) => (
                  <NavLink
                    key={id}
                    to={id}
                    className={({ isActive }) => `
                  w-[34px] h-[34px] text-sm flex justify-center items-center rounded-[8px] cursor-pointer shadow-2xl leading-none font-semibold 
                  ${isActive ? 'bg-white border text-text-default border-border-default' : 'hover:bg-hover-default/50 '}`}
                  >
                    {number}
                  </NavLink>
                ))}
              </div>
              <QuickActions />
              <AddSportsBook />
            </div>
          </div>
        </div>

        <div className="flex-1 h-full overflow-auto">
          <div>
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  )
}
