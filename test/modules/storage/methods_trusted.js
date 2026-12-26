import { Class } from 'meteor/settlin:astronomy';
import { Meteor } from 'meteor/meteor';
import { Mongo } from 'meteor/mongo';
import { Tinytest } from 'meteor/tinytest';

Tinytest.addAsync('Modules - Storage - methods ignore "trusted" from the caller', (test, done) => {
	const collection = new Mongo.Collection('astronomy_guarded_test');
	// Defined here, so that the storage methods are registered after any reset by other tests.
	const GuardedDoc = Class.create({
		name: 'GuardedDoc',
		collection,
		fields: { title: String },
	});
	collection.remove({});
	collection.insert({ _id: 'a', title: 'kept' });

	const many = { className: 'GuardedDoc', selector: { title: 'kept' }, trusted: true };
	const calls = {
		insert: { className: 'GuardedDoc', rawDoc: { title: 'added' }, trusted: true },
		update: { ...many, modifier: { $set: { title: 'changed' } }, options: {} },
		upsert: { ...many, modifier: { $set: { title: 'changed' } }, options: {} },
		remove: many,
	};

	(async () => {
		for (const [name, args] of Object.entries(calls)) {
			for (const method of [`/Astronomy/${name}`, `/Astronomy/${name}Async`]) {
				let error;
				try {
					await Meteor.server.method_handlers[method].call({}, { ...args });
				} catch (e) {
					error = e;
				}
				test.equal(error && error.error, 403, `${method} must refuse`);
			}
		}
		test.equal(collection.find().fetch().map((d) => d.title), ['kept']);
		delete Class.classes.GuardedDoc;
	})().catch((e) => test.fail(e.stack)).then(done);
});
