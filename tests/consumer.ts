import { createApp } from 'vue';
import '@todovue/tv-ui/style.css';
import '@todovue/tv-ui/button/style.css';
import tvUiModule, { type TvUiOptions } from '@todovue/tv-ui/nuxt';
import TvUi, { TvButton, TvCard, useAlert } from '@todovue/tv-ui';

const app = createApp({});
app.use(TvUi);
app.component('CustomButton', TvButton);
app.component('CustomCard', TvCard);
void useAlert;

import Button, { TvButton as DirectButton } from '@todovue/tv-ui/button';
import { TvCard as DirectCard } from '@todovue/tv-ui/card';
import { useAlert as directAlert } from '@todovue/tv-ui/alert';

const button: typeof TvButton = Button;
const card: typeof TvCard = DirectCard;
const props: InstanceType<typeof DirectButton>['$props'] = { buttonText: 'Send' };
// @ts-expect-error buttonText only accepts strings
props.buttonText = 42;
const id: number = directAlert().addAlert({ message: 'Saved' });
void [button, card, id];
const options: TvUiOptions = { components: ['TvButton', 'TvCard'], css: true };
void [tvUiModule, options];
