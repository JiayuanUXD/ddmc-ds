import { MemoryRouter, useLocation } from 'react-router'
import { expect, it } from 'vitest'
import { render } from 'vitest-browser-react'
import { PreviewPage } from '../../src/preview/PreviewPage.js'

function Location() {
  return <output data-testid="location">{useLocation().search}</output>
}

it.each(['叮咚买菜 品质之爱', '寻味中国', '有机汇'])('首页特色专区「%s」进入品质之爱并可返回', async label => {
  const screen = await render(
    <MemoryRouter initialEntries={['/preview.html?kind=page&id=home']}>
      <PreviewPage />
      <Location />
    </MemoryRouter>,
  )
  await screen.getByRole('button', { name: label, exact: true }).click()
  await expect.element(screen.getByTestId('location')).toHaveTextContent('id=quality-love')
  expect(screen.container.querySelector('[data-ddmc-component="QualityProductCard"]')).not.toBeNull()
  await screen.getByRole('button', { name: '返回', exact: true }).click()
  await expect.element(screen.getByTestId('location')).toHaveTextContent('id=home')
  expect(screen.container.querySelector('[data-ddmc-block="HomeFeatures"]')).not.toBeNull()
})
