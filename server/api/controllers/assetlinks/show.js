module.exports = {
  async fn(inputs, exits) {
    const { androidPackageName, androidSha256Fingerprints } = sails.config.custom;

    return exits.success([
      {
        relation: ['delegate_permission/common.handle_all_urls'],
        target: {
          namespace: 'android_app',
          package_name: androidPackageName,
          sha256_cert_fingerprints: androidSha256Fingerprints,
        },
      },
    ]);
  },
};
