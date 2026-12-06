// Example: a messenger. The Top Pick job can send its photos with it.
import {IExtensionObject} from '../node_modules/pigallery2-extension-kit';
import {TestConfig} from '../config';

export const addSampleMessenger = (extension: IExtensionObject<TestConfig>): void => {
  extension.messengers.addMessenger<{
    text: string // same as the Ids below in the config array
  }>('SampleMessenger',
    /**
     * (Optional) Creating messenger config (these values will be requested in the TopPickJob)
     * Note: Jobs cant use typeconfig yet, so it uses a different way for configuration
     */
    [{
      id: 'text', // same as the keys in the function template above
      type: 'string',
      name: 'just a text',
      description: 'nothing to mention here',
      defaultValue: 'I hand picked these photos just for you:',
    }],
    {
      sendMedia: async (c, m) => {
        console.log('config got:', c.text);
        // we are not sending the photos anywhere, just logging them on the console.
        console.log(m);
      }
    });
};
