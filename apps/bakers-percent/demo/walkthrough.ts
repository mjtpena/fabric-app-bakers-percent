import type { DemoScript } from '@x10/shared/demo';

export const script: DemoScript = {
  title: "Baker's Percent",
  scenes: [
    {
      name: 'Hook & Bowl',
      say: [
        'Multiplying a holiday cookie recipe by twelve for the fair usually ruins the salt and leavening.',
        "Baker's Percent stores every formula against flour at one hundred percent inside a live glass mixing bowl.",
        'On the left, the flour gauge anchors every layer so you can read ratios at a glance.',
      ],
      run: async ({ page }) => {
        await page.goto('/#/');
        await page.getByTestId('bowl-total-grams').waitFor();
      },
    },
    {
      name: 'Lens & Today Focus',
      say: [
        'Switch to the Linear versus adjusted lens to inspect how sublinear rules tame salt and baking soda.',
        'The Today panel ranks planned batches, untested scales above four times, and rounding errors above three percent.',
        'Selecting the ten-times ginger snaps batch swells the bowl, draws naive ghost lines, and flags test at scale first.',
      ],
      run: async ({ page }) => {
        await page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Linear vs adjusted/ }).click();
        await page.getByRole('button', { name: /Molasses Ginger Snaps/ }).first().click();
        await page.getByTestId('test-at-scale-warning').waitFor();
      },
    },
    {
      name: 'Rounding & View-As',
      say: [
        'When a spice line exceeds three percent rounding error, the bowl notches that layer and offers the nearest safe factor.',
        'Switching View-As between Head baker and Baker scopes the bench to house recipes or your own.',
      ],
      run: async ({ page }) => {
        await page.getByRole('button', { name: /Brown-Butter Oat Rounds/ }).first().click();
        await page.getByTestId('rounding-warning').waitFor();
        await page.getByRole('radio', { name: 'Baker', exact: true }).click();
        await page.getByRole('radio', { name: 'Head baker' }).click();
      },
    },
    {
      name: 'Pan Ratio & Scale Sheet',
      say: [
        'In the Pan drawer, converting a twenty centimetre round tin to a twenty-three by thirty-three slab computes two point four two automatically.',
        'Applying that ratio updates the bowl and the printable Scale sheet with pre-weigh bags and identical gram totals.',
        'Head bakers sign off tested formulas on the Recipe card so every fair batch bakes like the first tray.',
      ],
      run: async ({ page }) => {
        await page.getByRole('link', { name: 'Pan drawer' }).click();
        await page.getByRole('button', { name: /Apply ×2\.42 to bowl/ }).click();
        await page.getByRole('link', { name: 'Scale sheet' }).click();
        await page.getByTestId('sheet-total-grams').waitFor();
      },
    },
  ],
};
