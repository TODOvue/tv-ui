import { createApp } from 'vue';
import TvUi, { TvButton, TvCard, useAlert } from '@todovue/tv-ui';

const app = createApp({});
app.use(TvUi);
app.component('CustomButton', TvButton);
app.component('CustomCard', TvCard);
void useAlert;
