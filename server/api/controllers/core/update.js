const { getRequestPublicUrl } = require('../../../utils/public-urls');

const Errors = {
  CORE_NOT_FOUND: { coreNotFound: 'Core not found' },
  INSUFFICIENT_PERMISSIONS: { insufficientPermissions: 'Insufficient permissions' },
};

module.exports = {
  inputs: {
    registrationEnabled: {
      type: 'boolean',
    },
    localRegistrationEnabled: {
      type: 'boolean',
    },
    ssoRegistrationEnabled: {
      type: 'boolean',
    },
    oidcOnlyRegistration: {
      type: 'boolean',
    },
    projectCreationAllEnabled: {
      type: 'boolean',
    },
    syncSsoDataOnAuth: {
      type: 'boolean',
    },
    syncSsoAdminOnAuth: {
      type: 'boolean',
    },
    allowedRegisterDomains: {
      type: 'json',
    },
  },

  exits: {
    coreNotFound: { responseType: 'notFound' },
    insufficientPermissions: { responseType: 'forbidden' },
  },

  async fn(inputs) {
    const { currentUser } = this.req;
    if (sails.config.custom.demoMode) {
      throw Errors.INSUFFICIENT_PERMISSIONS;
    }

    if (!currentUser.isAdmin) {
      throw Errors.INSUFFICIENT_PERMISSIONS;
    }

    let core = await Core.findOne({ id: 0 });
    if (!core) {
      throw Errors.CORE_NOT_FOUND;
    }
    const values = _.pick(inputs, ['registrationEnabled', 'localRegistrationEnabled', 'ssoRegistrationEnabled', 'oidcOnlyRegistration', 'projectCreationAllEnabled', 'syncSsoDataOnAuth', 'syncSsoAdminOnAuth']);

    if (inputs.allowedRegisterDomains !== undefined) {
      values.allowedRegisterDomains = _.uniq(inputs.allowedRegisterDomains.map((d) => d.trim().toLowerCase()).filter(Boolean));
    }

    const publicUrl = getRequestPublicUrl(this.req, sails.config.custom.publicUrls, sails.config.custom.baseUrl);
    const ssoUrls = {
      ...sails.config.custom.ssoUrls,
      ...(sails.config.custom.permissiveOidcProxy && { oidc: `${publicUrl}/auth/oidc` }),
    };

    const prevCore = { ...core };
    core = await Core.updateOne({ id: 0 }).set({ updatedById: currentUser.id, ...values });
    const coreItem = {
      id: core.id,
      ssoRegistrationEnabled: core.ssoRegistrationEnabled,
      localRegistrationEnabled: core.localRegistrationEnabled,
      registrationEnabled: core.registrationEnabled,
      oidcOnlyRegistration: sails.helpers.core.isOidcOnlyRegistration(core),
      oidcOnlyRegistrationEnforced: sails.config.custom.oidcOnlyRegistrationEnforced,
      projectCreationAllEnabled: core.projectCreationAllEnabled,
      syncSsoDataOnAuth: core.syncSsoDataOnAuth,
      syncSsoAdminOnAuth: core.syncSsoAdminOnAuth,
      allowedRegisterDomains: core.allowedRegisterDomains.join(';'),
      ssoUrls,
      ssoAvailable: sails.config.custom.ssoAvailable,
      oidcEnabledMethods: sails.config.custom.oidcEnabledMethods,
      demoMode: sails.config.custom.demoMode,
      mailServiceAvailable: sails.config.custom.mailServiceAvailable,
      mailServiceInboundEmail: sails.config.custom.mailServiceInboundEmail,
      hyperdxEnabled: sails.config.custom.hyperdxEnabled,
      hyperdxApiKey: sails.config.custom.hyperdxApiKey,
      hyperdxInstanceName: sails.config.custom.hyperdxInstanceName,
      hyperdxTracePropagationTargets: sails.config.custom.hyperdxTracePropagationTargets,
      otelUrl: sails.config.custom.otelUrl,
      otelUrlFormat: sails.config.custom.otelUrlFormat,
      createdAt: core.createdAt,
      createdById: core.createdById,
      updatedAt: core.updatedAt,
      updatedById: core.updatedById,
    };

    const users = await sails.helpers.users.getMany();
    const userIds = sails.helpers.utils.mapRecords(users);
    userIds.forEach((userId) => {
      sails.sockets.broadcast(
        `user:${userId}`,
        'coreSettingsUpdate',
        {
          item: coreItem,
        },
        this.req,
      );
    });

    await sails.helpers.actions.createOne.with({
      values: {
        scope: Action.Scopes.INSTANCE,
        type: Action.Types.INSTANCE_UPDATE,
        data: {
          prevRegistrationEnabled: values.registrationEnabled !== undefined ? prevCore.registrationEnabled : undefined,
          registrationEnabled: values.registrationEnabled !== undefined ? core.registrationEnabled : undefined,
          prevLocalRegistrationEnabled: values.localRegistrationEnabled !== undefined ? prevCore.localRegistrationEnabled : undefined,
          localRegistrationEnabled: values.localRegistrationEnabled !== undefined ? core.localRegistrationEnabled : undefined,
          prevSsoRegistrationEnabled: values.ssoRegistrationEnabled !== undefined ? prevCore.ssoRegistrationEnabled : undefined,
          ssoRegistrationEnabled: values.ssoRegistrationEnabled !== undefined ? core.ssoRegistrationEnabled : undefined,
          prevOidcOnlyRegistration: values.oidcOnlyRegistration !== undefined ? prevCore.oidcOnlyRegistration : undefined,
          oidcOnlyRegistration: values.oidcOnlyRegistration !== undefined ? core.oidcOnlyRegistration : undefined,
          prevProjectCreationAllEnabled: values.projectCreationAllEnabled !== undefined ? prevCore.projectCreationAllEnabled : undefined,
          projectCreationAllEnabled: values.projectCreationAllEnabled !== undefined ? core.projectCreationAllEnabled : undefined,
          prevSyncSsoDataOnAuth: values.syncSsoDataOnAuth !== undefined ? prevCore.syncSsoDataOnAuth : undefined,
          syncSsoDataOnAuth: values.syncSsoDataOnAuth !== undefined ? core.syncSsoDataOnAuth : undefined,
          prevSyncSsoAdminOnAuth: values.syncSsoAdminOnAuth !== undefined ? prevCore.syncSsoAdminOnAuth : undefined,
          syncSsoAdminOnAuth: values.syncSsoAdminOnAuth !== undefined ? core.syncSsoAdminOnAuth : undefined,
          prevAllowedRegisterDomains: inputs.allowedRegisterDomains !== undefined ? prevCore.allowedRegisterDomains : undefined,
          allowedRegisterDomains: inputs.allowedRegisterDomains !== undefined ? core.allowedRegisterDomains : undefined,
        },
      },
      currentUser,
      request: this.req,
    });

    return {
      item: coreItem,
    };
  },
};
