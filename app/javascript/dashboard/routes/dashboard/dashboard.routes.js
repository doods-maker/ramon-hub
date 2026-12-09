import settings from './settings/settings.routes';
import conversation from './conversation/conversation.routes';
import { routes as searchRoutes } from '../../modules/search/search.routes';
import { routes as contactRoutes } from './contacts/routes';
import { routes as companyRoutes } from './companies/routes';
import { routes as notificationRoutes } from './notifications/routes';
import { routes as inboxRoutes } from './inbox/routes';
import { frontendURL } from '../../helper/URLHelper';
import helpcenterRoutes from './helpcenter/helpcenter.routes';
import campaignsRoutes from './campaigns/campaigns.routes';
import { routes as captainRoutes } from './captain/captain.routes';
import { routes as ramonRoutes } from './ramon/ramon.routes';
import { tokenDoHash } from './ramon/helpers/linkTv';
import AppContainer from './Dashboard.vue';
import Suspended from './suspended/Index.vue';
import NoAccounts from './noAccounts/Index.vue';
import OnboardingAccountDetails from './onboarding/Index.vue';

export default {
  routes: [
    {
      path: frontendURL('accounts/:accountId'),
      component: AppContainer,
      children: [
        ...captainRoutes,
        ...inboxRoutes,
        ...conversation.routes,
        ...settings.routes,
        ...contactRoutes,
        ...companyRoutes,
        ...searchRoutes,
        ...notificationRoutes,
        ...helpcenterRoutes.routes,
        ...campaignsRoutes.routes,
        ...ramonRoutes,
      ],
    },
    {
      path: frontendURL('accounts/:accountId/onboarding'),
      name: 'onboarding_account_details',
      meta: {
        permissions: ['administrator', 'agent', 'custom_role'],
      },
      component: OnboardingAccountDetails,
    },
    {
      // Placar de TV: fora do AppContainer de propósito — página standalone
      // sem chrome, pensada pra ficar aberta numa TV do escritório.
      path: frontendURL('accounts/:accountId/tv'),
      name: 'ramon_tv',
      meta: {
        permissions: ['administrator'],
      },
      component: () => import('./ramon/pages/TvBoard.vue'),
    },
    {
      // Mesmo placar pelo link só de leitura (RS-22): sem login nem sessão de admin na TV.
      // O token vem no fragmento (/app/tv#t=…), que não vai ao servidor nem ao log, e só abre
      // os dados da TV (Public::RamonTvController); o admin gera/revoga em Resultados → TV.
      path: frontendURL('tv'),
      name: 'ramon_tv_publica',
      meta: { publica: true },
      props: route => ({ publica: true, token: tokenDoHash(route.hash) }),
      component: () => import('./ramon/pages/TvBoard.vue'),
    },
    {
      path: frontendURL('accounts/:accountId/suspended'),
      name: 'account_suspended',
      meta: {
        permissions: ['administrator', 'agent', 'custom_role'],
      },
      component: Suspended,
    },
    {
      path: frontendURL('no-accounts'),
      name: 'no_accounts',
      component: NoAccounts,
    },
  ],
};
