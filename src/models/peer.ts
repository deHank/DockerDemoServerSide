import {
    // Assuming these types are exported from your mediasoup dependency
    DtlsParameters,
    Transport,
    Producer,
    Consumer,
    RtpParameters,
    RtpCapabilities,
    MediaKind,
    // ConsumerType,
  } from 'mediasoup-client/types';
  import * as mediasoup from 'mediasoup';
  
  // Interface for the consumer's return parameters (the "params" object)
  interface ConsumerParams {
    producerId: string;
    id: string;
    kind: MediaKind;
    rtpParameters: RtpParameters;
    // type: ConsumerType;
    producerPaused: boolean;
  }
  
  export class Peer {
    public readonly id: string;
    public readonly name: string;
    public readonly transports: Map<string, mediasoup.types.Transport>;
    public readonly consumers: Map<string, Consumer>;
    public readonly producers: Map<string, Producer>;
  
    constructor(socket_id: string, name: string) {
      this.id = socket_id;
      this.name = name;
      this.transports = new Map<string, mediasoup.types.Transport>();
      this.consumers = new Map<string, Consumer>();
      this.producers = new Map<string, Producer>();
    }
  
    public addTransport(transport: mediasoup.types.Transport): void {
      this.transports.set(transport.id, transport);
    }
  
    public async connectTransport(
      transport_id: string,
      dtlsParameters: DtlsParameters
    ): Promise<void> {
      const transport = this.transports.get(transport_id);
      if (!transport) return;
      
      await transport.connect({
       dtlsParameters
      });
    }
  
    public async createProducer(
      producerTransportId: string,
      rtpParameters: RtpParameters,
      kind: MediaKind // 'audio' | 'video'
      
    ): Promise<Producer | undefined> {
      const transport = this.transports.get(producerTransportId);
      if (!transport) {
        // TODO: proper error handling if transport is null
        console.error(`Transport with ID ${producerTransportId} not found.`);
        return;
      }
  
      const producer: Producer = await transport.produce({
        kind,
        rtpParameters,
      });
  
      this.producers.set(producer.id, producer);
  
      producer.on(
        'transportclose',
        function (this: Peer) { // Use 'this: Peer' for proper type context
          console.log('Producer transport close', { name: this.name, producer_id: producer.id });
          producer.close();
          this.producers.delete(producer.id);
        }.bind(this)
      );
  
      return producer;
    }
  
    public async createConsumer(
      consumer_transport_id: string,
      producer_id: string,
      rtpParameters: RtpParameters
    ): Promise<{ consumer: Consumer; params: ConsumerParams } | undefined> {
      const consumerTransport = this.transports.get(consumer_transport_id);
      if (!consumerTransport) {
        console.error(`Consumer Transport with ID ${consumer_transport_id} not found.`);
        return;
      }
  
      let consumer: Consumer;
      try {
        consumer = await consumerTransport.consume({
          producerId: producer_id,
          rtpParameters: rtpParameters,  
        //   paused: false, // producer.kind === 'video',
        });
      } catch (error) {
        console.error('Consume failed', error);
        return;
      }
  
    //   if (consumer.type === 'simulcast') {
    //     await consumer.setPreferredLayers({
    //       spatialLayer: 2,
    //       temporalLayer: 2,
    //     });
    //   }
  
      this.consumers.set(consumer.id, consumer);
  
      consumer.on(
        'transportclose',
        function (this: Peer) {
          console.log('Consumer transport close', { name: this.name, consumer_id: consumer.id });
          this.consumers.delete(consumer.id);
        }.bind(this)
      );
  
      const params: ConsumerParams = {
        producerId: producer_id,
        id: consumer.id,
        kind: consumer.kind,
        rtpParameters: consumer.rtpParameters,
        // type: consumer.type,
        producerPaused: consumer.paused,
      };
  
      return {
        consumer,
        params,
      };
    }
  
    public closeProducer(producer_id: string): void {
      try {
        this.producers.get(producer_id)?.close();
      } catch (e) {
        console.warn('Error closing producer:', e);
      }
  
      this.producers.delete(producer_id);
    }
  
    public getProducer(producer_id: string): Producer | undefined {
      return this.producers.get(producer_id);
    }
  
    public close(): void {
      this.transports.forEach((transport) => transport.close());
      // Note: Closing transports also triggers 'transportclose' listeners on producers/consumers,
      // which will clean up the respective maps.
    }
  
    public removeConsumer(consumer_id: string): void {
      this.consumers.delete(consumer_id);
    }
  }